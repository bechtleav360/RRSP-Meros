using Meros.PlanningProject.WorkPackage;
using Meros.Project;
using Meros.Project.Portfolio;
using Meros.Project.Program;
using Meros.Protocol;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Engine.Sync;
using Signum.Utilities.ExpressionTrees;
using Signum.Word;
using System.Collections.Frozen;

namespace Meros.PortfolioExt.InitiationRequest;

public static class InitiationRequestLogic
{
    public static ResetLazy<FrozenDictionary<Lite<PortfolioEvaluationCriteriaEntity>, PortfolioEvaluationCriteriaEntity>> CriteriaLazy = null!;
    public static ResetLazy<FrozenDictionary<Lite<PortfolioEvaluationDimensionEntity>, PortfolioEvaluationDimensionEntity>> DimensionLazy = null!;
    public static ResetLazy<InitiationRequestGlobalConfigurationEntity> GlobalConfigurationLazy = null!;

    [AutoExpressionField]
    public static InitiationRequestEntity? ApprovedInitiationRequest(this IDomainEntity e) =>
        As.Expression(() => e.MyInitiationRequest().Where(a => a.State == InitiationRequestState.Approved)
        .OrderByDescending(ir => ir.ApprovedOn).ThenByDescending(ir => ir.DateOfRequest).SingleOrDefaultEx());

    [AutoExpressionField]
    public static InitiationRequestEntity? MyLastInitiationRequest(this IDomainEntity e) =>
        As.Expression(() => e.MyInitiationRequest().SingleOrDefaultEx(a => a.IsLast));

    [AutoExpressionField]
    public static IQueryable<InitiationRequestEntity> MyInitiationRequest(this IDomainEntity e) =>
        As.Expression(() => Database.Query<InitiationRequestEntity>().Where(a => a.FromDomain.Is(e)));

    [AutoExpressionField]
    public static IQueryable<InitiationRequestEntity> IncomingInitiationRequests(this IDomainEntity e) =>
        As.Expression(() => Database.Query<InitiationRequestEntity>().Where(a => a.ParentDomain.Is(e)));

    [AutoExpressionField]
    public static string RunningProjectsCount(this ProgramEntity e) =>
        As.Expression(() => $"{e.Projects().Where(p => p.Phase == ProjectPhase.Executing).Count()} / {e.IncomingInitiationRequests().Where(i => i.IsLast).Count()}");

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<InitiationRequestEntity>()
            .WithUniqueIndex(a => new { a.FromDomain }, where: a => a.IsLast)
            .WithUniqueIndex(a => new { a.FromDomain }, where: a => /*a.IsActive*/ a.State != InitiationRequestState.Approved && a.State != InitiationRequestState.Declined)
            .WithUniqueIndexMList(a=>a.CustomProperties, mle => new { mle.Parent, mle.Element.Property })
            .WithIndexMList(a => a.EvaluationCriteriaValues, mle => new { mle.Parent, mle.Element.Criteria })
            .WithIndexMList(a => a.EvaluationDimensionScores, mle => new { mle.Parent, mle.Element.Dimension })
            .WithExpressionWithParameter(InitiationRequestMessage.Dimension, token => DimensionLazy.Value.Keys, (init, criteria) => init.EvaluationDimensionScores.SingleOrDefault(a => a.Dimension.Is(criteria))!.Score, autoExpand: true)
            .WithExpressionWithParameter(InitiationRequestMessage.Criteria, token => CriteriaLazy.Value.Keys, (init, criteria) => init.EvaluationCriteriaValues.SingleOrDefault(a => a.Criteria.Is(criteria))!.Value)
            .WithLiteModel(ir => new InitRequestLiteModel { Title = ir.Title, ApprovedOn = ir.ApprovedOn})
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Title,
                e.Initiator,
                e.State,
                e.DateOfRequest,
                e.ParentDomain,
                e.FromDomain,
                e.TotalScore,
                e.IsLast,
            });

        sb.Include<InitiationRequestPropertyEntity>()
            .WithUniqueIndex(ir => new { ir.Parent, ir.ShortName })
            .WithSave(InitiationRequestPropertyOperation.Save)
            .WithDelete(InitiationRequestPropertyOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.ShortName,
                e.DisplayName,
                e.Type,
                e.HelpText,
                e.Parent
            });

        sb.Include<InitiationRequestGlobalConfigurationEntity>()
            .WithSave(PortfolioGlobalConfigurationOperation.Save)
            .WithVirtualMList(a => a.EvaluationDimensions, a => a.GlobalConfiguration, onRemove: (a, g) => { a.GlobalConfiguration = null; a.Save(); })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
            });

        sb.Include<PortfolioEvaluationDimensionEntity>()
            .WithVirtualMList(a => a.EvaluationCriterias, a => a.Dimension, onRemove: (a, g) => { a.Dimension = null; a.Save(); })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name
            });

        GlobalConfigurationLazy = sb.GlobalLazy(() => Database.Query<InitiationRequestGlobalConfigurationEntity>().SingleEx(), new InvalidateWith(typeof(InitiationRequestGlobalConfigurationEntity)));

        QueryLogic.Expressions.Register((IDomainEntity e) => e.IncomingInitiationRequests()).Do(a => a.IsApplicable = parent => parent.Type.CleanType() != typeof(ProjectEntity));
        QueryLogic.Expressions.Register((IDomainEntity e) => e.MyLastInitiationRequest());
        QueryLogic.Expressions.Register((IDomainEntity e) => e.MyInitiationRequest());
        QueryLogic.Expressions.Register((IDomainEntity e) => e.ApprovedInitiationRequest(), InitiationMessage.ApprovedInitiationRequest);

        QueryLogic.Expressions.Register((ProgramEntity p) => p.RunningProjectsCount(), PortfolioMessage.RunningProjectsCount);

        QueryLogic.Queries.Register(InitiationRequestQuery.InitRequestParents, () => DynamicQueryCore.Manual(async (request, descriptions, token) =>
        {
            var tooDeep = request.AllTokens().Where(a => a.Parent != null );

            if (tooDeep.Any())
                throw new UnauthorizedAccessException(tooDeep.ToString(", "));

            var portfolios = Database.Query<PortfolioEntity>().DisableQueryFilter().Select(p => new InitParentInfo
            {
                Entity = (Lite<IDomainEntity>)p.ToLite(),
                Type = p.GetType().NiceName(),
                Name = p.Name,
                StartDate = p.StartYear == null ? null : new DateOnly(p.StartYear.Value, 1, 1),
                EndDate = p.EndYear == null ? null : new DateOnly(p.EndYear.Value, 12, 31),
                Responsible = p.Responsible,
            }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token, forConcat: true);

            var programs = Database.Query<ProgramEntity>().DisableQueryFilter().Select(p => new InitParentInfo
            {
                Entity = (Lite<IDomainEntity>)p.ToLite(),
                Type = p.GetType().NiceName(),
                Name = p.Name,
                StartDate = p.PlannedStartDate,
                EndDate = p.PlannedEndDate,
                Responsible = p.Manager,
            }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token, forConcat: true);
         
            return (await portfolios).Concat(await programs)
                .OrderBy(request.Orders)
                .Select(request.Columns)
                .TryPaginate(request.Pagination);
        })
        .ColumnProperyRoutes(a => a.Name,
            PropertyRoute.Construct((PortfolioEntity comp) => comp.Name),
            PropertyRoute.Construct((ProgramEntity prg) => prg.Name))
        .ColumnProperyRoutes(a => a.StartDate,
            PropertyRoute.Construct((PortfolioEntity p) => p.StartYear))
        .ColumnDisplayName(a => a.StartDate, PortfolioMessage.StartDate)
        .ColumnProperyRoutes(a => a.EndDate,
            PropertyRoute.Construct((PortfolioEntity p) => p.EndYear))

        .ColumnDisplayName(a => a.EndDate, PortfolioMessage.EndDate)
        .ColumnProperyRoutes(a => a.Responsible,
            PropertyRoute.Construct((PortfolioEntity p) => p.Responsible),
            PropertyRoute.Construct((ProgramEntity prj) => prj.Manager))
      , entityImplementations: Implementations.By(typeof(PortfolioEntity), typeof(ProgramEntity)));
        QueryAuthLogic.SetMaxAutomaticUpgrade(InitiationRequestQuery.InitRequestParents, QueryAllowed.EmbeddedOnly);

        InitiationRequestCache = sb.GlobalLazy(() => Database.Query<InitiationRequestEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(InitiationRequestEntity)));
        
        ProjectInitiationRequestGraph.Register();

        CriteriaLazy = sb.GlobalLazy(() => Database.Query<PortfolioEvaluationCriteriaEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
            new InvalidateWith(typeof(PortfolioEvaluationCriteriaEntity)));


        DimensionLazy = sb.GlobalLazy(() => Database.Query<PortfolioEvaluationDimensionEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
            new InvalidateWith(typeof(PortfolioEvaluationDimensionEntity)));

        WordModelLogic.RegisterWordModel<ProjectInitiationRequestWordModel>(null);

        DomainRoleLogic.RegisterModuleName(typeof(InitiationRequestLogic), () => typeof(InitiationRequestEntity).NicePluralName());
        DomainRoleLogic.RegisterDomain<InitiationRequestEntity>(ir => ir.FromDomain!, compile: true);
        DomainRoleLogic.RegisterDomainByParent<InitiationRequestEntity>(ir => ir.ParentDomain!, compile: true);
        
        DomainRoleLogic.RegisterDomain<InitiationRequestPropertyEntity>(irp => irp.Parent!, compile: true);
        DomainRoleLogic.RegisterDomain<ProjectPrioritizationEntity>(ir => ir.Portfolio!, compile: true);

        QueryUtils.RegisterOrderAdapter((GoalProgresDTO e) => e.Progress);
    }

    static ResetLazy<FrozenDictionary<Lite<InitiationRequestEntity>, InitiationRequestEntity>> InitiationRequestCache = null!;
    public static InitiationRequestEntity RetrieveFromCache(this Lite<InitiationRequestEntity> initiationRequest)
    {
        return InitiationRequestCache.Value.GetOrThrow(initiationRequest);
    }

    public static void SyncEvaluations(this InitiationRequestEntity req)
    {
        var conf = GlobalConfigurationLazy.Value;

        var confDimension = conf.EvaluationDimensions.ToDictionaryEx(n => n.ToLite());

        Synchronizer.Synchronize(
              newDictionary: confDimension,
              oldDictionary: req.EvaluationDimensionScores.ToDictionary(o => o.Dimension),
              createNew: (k, n) =>
              {
                  req.EvaluationDimensionScores.Add(new PortfolioDimensionScoreEmbedded
                  {
                      Dimension = k,
                      Score = null,
                  });
              },
              removeOld: (k, o) =>
              {
                  req.EvaluationDimensionScores.Remove(o);
              },
              merge: null);

        Synchronizer.Synchronize(
              newDictionary: conf.EvaluationDimensions.SelectMany(a => a.EvaluationCriterias).ToDictionaryEx(n => n.ToLite()),
              oldDictionary: req.EvaluationCriteriaValues.ToDictionary(o => o.Criteria),
              createNew: (k, n) =>
              {
                  req.EvaluationCriteriaValues.Add(new PortfolioEvaluationCriteriaValueEmbedded
                  {
                      Criteria = k,
                      Dimension = n.Dimension!,
                      Value = null,
                  });
              },
              removeOld: (k, o) =>
              {
                  req.EvaluationCriteriaValues.Remove(o);
              },
              merge: (k, n, o) =>
              {
                  o.Dimension = n.Dimension!;
              });


        var reqCriterias = req.EvaluationCriteriaValues.ToDictionaryEx(a => a.Criteria);
        var reqDimensions = req.EvaluationDimensionScores.ToDictionaryEx(a => a.Dimension);
        foreach (var item in req.EvaluationDimensionScores)
        {
            var dim = confDimension.GetOrThrow(item.Dimension);

            var values = (from ec in dim.EvaluationCriterias
                          let ev = reqCriterias.GetOrThrow(ec.ToLite())
                          select new
                          {
                              ec,
                              weightValue = ev.Value == null ? (decimal?)null :
                                ec.Weight * (ec.Reverse ? 4 - (int)ev.Value : (int)ev.Value),
                              ec.Weight,
                          }).ToList();

            var score = reqDimensions.GetOrThrow(item.Dimension);

            score.Score = values.Any(a => a.weightValue == null) || values.Sum(a => a.Weight) == 0 ? null :
                (int)Math.Round(100 * values.Sum(a => a.weightValue!.Value) / (4 * values.Sum(a => a.Weight)));
        }

        req.TotalScore = req.EvaluationDimensionScores.Any(a => a.Score == null) || confDimension.Sum(a => a.Value.Weight) == 0 ? null :
            (int)Math.Round(req.EvaluationDimensionScores.Sum(a => a.Score!.Value * confDimension.GetOrThrow(a.Dimension).Weight) / confDimension.Sum(a => a.Value.Weight));

    }
}

public class ProjectInitiationRequestWordModel : WordModel<InitiationRequestEntity>
{
    public ProjectInitiationRequestWordModel(InitiationRequestEntity entity) : base(entity)
    {
    }
}

public class ProjectInitiationRequestGraph : Graph<InitiationRequestEntity, InitiationRequestState>
{
    public static void Register()
    {
        GetState = f => f.State;

        new ConstructFrom<ProjectEntity>(InitiationRequestOperation.CreateInitiationRequestFromProject)
        {
            ToStates = { InitiationRequestState.Draft },
            Construct = (e, _) =>
            {
                if (Database.Query<InitiationRequestEntity>().Where(a => a.FromDomain.Is(e) && a.IsActive).Any())
                    throw new ApplicationException(InitiationRequestMessage._0AlreadyHasActiveInitiationRequest.NiceToString(e));

                return new InitiationRequestEntity
                {
                    FromDomain = e.ToLite(),
                    Title = e.Name,
                    Manager = e.Manager,
                    AverageDailyRate = e.AverageDailyRate,
                    State = InitiationRequestState.Draft,
                };
            },
        }.Register();

        new ConstructFrom<ProgramEntity>(InitiationRequestOperation.CreateInitiationRequestFromProgram)
        {
            ToStates = { InitiationRequestState.Draft },
            Construct = (e, _) =>
            {
                if (Database.Query<InitiationRequestEntity>().Where(a => a.FromDomain.Is(e) && a.IsActive).Any())
                    throw new InvalidOperationException(InitiationRequestMessage._0AlreadyHasActiveInitiationRequest.NiceToString(e));

                return new InitiationRequestEntity
                {
                    FromDomain = e.ToLite(),
                    Title = e.Name,
                    Manager = e.Manager,
                    AverageDailyRate = e.AverageDailyRate,
                    State = InitiationRequestState.Draft,
                };
            },
        }.Register();

        new Execute(InitiationRequestOperation.Save)
        {
            FromToStates = { 
                (from: InitiationRequestState.Draft, to: InitiationRequestState.Draft),
                (from: InitiationRequestState.InEvaluation, to: InitiationRequestState.InEvaluation)
            },
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => 
            {
                if (e.IsNew)
                {
                    Database.Query<InitiationRequestEntity>()
                        .Where(a => a.FromDomain.Is(e.FromDomain) && a.IsLast)
                        .UnsafeUpdate()
                        .Set(a => a.IsLast, a => false)
                        .Execute();
                    e.IsLast = true;
                    e.Save();
                }

                if (e.State == InitiationRequestState.InEvaluation)
                    e.SyncEvaluations();
            },
        }.Register();

        new Execute(InitiationRequestOperation.Request)
        {
            FromStates = { InitiationRequestState.Draft },
            ToStates = { InitiationRequestState.Requested},
            CanBeModified = true,
            Execute = (e, _) =>
            {
                e.State = InitiationRequestState.Requested;
            },
        }.Register();

        new Execute(InitiationRequestOperation.BackToRequester)
        {
            FromToStates =
            {
                (from: InitiationRequestState.Requested, to: InitiationRequestState.Draft),
          
            },
            CanBeModified = true,
            Execute = (e, args) =>
            {
                e.MessageForRequester = args.TryGetArgC<string>();
                if (e.MessageForRequester != null)
                    e.MessageForRequesterFrom = UserEntity.Current;

                e.State = InitiationRequestState.Draft;
            },
        }.Register();

        new Execute(InitiationRequestOperation.Rollback)
        {
            FromToStates =
            {
                (from: InitiationRequestState.InEvaluation, to: InitiationRequestState.Requested),
                (from: InitiationRequestState.EvaluationFinished, to: InitiationRequestState.InEvaluation),
                //(from: InitiationRequestState.Approved, to: InitiationRequestState.EvaluationFinished),
                //(from: InitiationRequestState.Declined, to: InitiationRequestState.EvaluationFinished),
                (from: InitiationRequestState.Suspended, to: InitiationRequestState.EvaluationFinished),
            },
            CanBeModified = true,
            Execute = (e, args) =>
            {
                e.State = e.State switch
                {
                    InitiationRequestState.InEvaluation => InitiationRequestState.Requested,
                    InitiationRequestState.EvaluationFinished => InitiationRequestState.InEvaluation,
                    //InitiationRequestState.Approved => InitiationRequestState.EvaluationFinished,
                    //InitiationRequestState.Declined => InitiationRequestState.EvaluationFinished,
                    InitiationRequestState.Suspended => InitiationRequestState.EvaluationFinished,
                    _ => throw new UnexpectedValueException(e.State)
                };
            },
        }.Register();

        new Execute(InitiationRequestOperation.StartEvaluation)
        {
            FromStates = { InitiationRequestState.Requested, InitiationRequestState.Suspended},
            ToStates = { InitiationRequestState.InEvaluation },
            Execute = (e, _) =>
            {
                e.State = InitiationRequestState.InEvaluation;
                e.SyncEvaluations();
            },
        }.Register();

       

        new Execute(InitiationRequestOperation.FinishEvaluation)
        {
            FromStates = { InitiationRequestState.InEvaluation },
            ToStates = { InitiationRequestState.EvaluationFinished},
            CanBeModified = true,
            Execute = (e, _) =>
            {
                e.State = InitiationRequestState.EvaluationFinished;
            },
        }.Register();

        new Execute(InitiationRequestOperation.ReopenEvaluation)
        {
            FromStates = { InitiationRequestState.Approved, InitiationRequestState.EvaluationFinished },
            ToStates = { InitiationRequestState.InEvaluation},
            CanExecute = e => e.IsLast ? null : InitiationRequestMessage._0AlreadyHasActiveInitiationRequest.NiceToString(e.ToString()),
            CanBeModified = true,
            Execute = (e, _) =>
            {
                e.State = InitiationRequestState.InEvaluation;
            },
        }.Register();

        new Execute(InitiationRequestOperation.Approve)
        {
            FromStates = { InitiationRequestState.EvaluationFinished},
            ToStates = { InitiationRequestState.Approved},
            CanBeModified = true,
            Execute = (e, args) =>
            {
                using (AuthLogic.Disable())
                {

                    var from = e.FromDomain.Retrieve();
                    if (from is ProgramEntity pg)
                    {
                        pg.Portfolio = (Lite<PortfolioEntity>)e.ParentDomain!;
                        pg.Execute(ProgramOperation.Save);
                    }
                    else if (from is ProjectEntity pj)
                    {
                        pj.Mixin<ProjectPortfolioMixin>().ParentDomain = e.ParentDomain;
                        pj.Execute(ProjectOperation.Save);
                    }
                }
                e.ApprovedOn = Clock.Now;
                e.State = InitiationRequestState.Approved;
            },
        }.Register();

        new Execute(InitiationRequestOperation.Suspend)
        {
            FromStates = { InitiationRequestState.EvaluationFinished},
            ToStates = { InitiationRequestState.Suspended },
            Execute = (e, _) =>
            {
                e.State = InitiationRequestState.Suspended;
            },
        }.Register();
        
        new Execute(InitiationRequestOperation.Decline)
        {
            FromStates = { InitiationRequestState.EvaluationFinished},
            ToStates = { InitiationRequestState.Declined},
            Execute = (e, args) =>
            {
                var rejectCause = args.GetArg<string>();
                e.DeclineReason = rejectCause;
                e.State = InitiationRequestState.Declined;
            },
        }.Register();

        new Execute(InitiationRequestOperation.Retry)
        {
            FromStates = { InitiationRequestState.Declined },
            ToStates = { InitiationRequestState.Draft },
            Execute = (e, _) =>
            {
                e.State = InitiationRequestState.Draft;
            },
        }.Register();
        new Delete(InitiationRequestOperation.Delete)
        {
            FromStates = { InitiationRequestState.Draft },
            Delete = (e, _) => 
            {   
                e.Delete();

                if (e.IsLast)
                {
                    Database.Query<InitiationRequestEntity>()
                        .Where(a => a.FromDomain.Is(e.FromDomain))
                        .OrderByDescending(a => a.CreationDate)
                        .Take(1)
                        .UnsafeUpdate()
                        .Set(a => a.IsLast, a => true)
                        .Execute();
                }
            },
        }.Register();


    }

   
}

public class BudgetDTO
{
    public decimal Budget;
    public decimal Allocated;
}


public class GoalProgresDTO
{
    public decimal? Progress;
}

public class InitParentInfo
{
    public Lite<IDomainEntity> Entity;
    public string Type;
    public string Name;
    public DateOnly? StartDate;
    public DateOnly? EndDate;
    public Lite<UserEntity>? Responsible;
}
