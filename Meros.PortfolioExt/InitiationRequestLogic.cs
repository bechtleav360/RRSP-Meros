using Meros.Planning.PSC;
using Meros.PortfolioExt;
using Meros.Project;
using Meros.Project.Customers;
using Meros.Protocol;
using Meros.Stakeholder;
using Meros.Tasks;
using Meros.WorkLogs.Scripts;
using Signum.Authorization;
using Signum.Engine.Sync;
using Signum.Word;
using System.Collections.Frozen;

namespace Meros.PortfolioExt;

public static class InitiationRequestLogic
{
    public static ResetLazy<FrozenDictionary<Lite<PortfolioEvaluationCriteriaEntity>, PortfolioEvaluationCriteriaEntity>> CriteriaLazy = null!;
    public static ResetLazy<FrozenDictionary<Lite<PortfolioEvaluationDimensionEntity>, PortfolioEvaluationDimensionEntity>> DimensionLazy = null!;

    [AutoExpressionField]
    public static Lite<Entity> Parent(this InitiationRequestEntity pir) => 
        As.Expression(() => (Lite<Entity>?)pir.AssignedProgram ?? pir.Portfolio!);

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> BechtleContacts(this InitiationRequestEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Domain.Is(e) && s.ContactGroup == StakeholderContactGroup.Bechtle));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> CustomerContacts(this InitiationRequestEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Domain.Is(e) && s.ContactGroup == StakeholderContactGroup.Customer));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> SupplierContacts(this InitiationRequestEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Domain.Is(e) && s.ContactGroup == StakeholderContactGroup.Supplier));

    [AutoExpressionField]
    public static InitiationRequestEntity? InitiationRequest(this ProjectEntity e) =>
        As.Expression(() => Database.Query<InitiationRequestEntity>().SingleOrDefault(a => a.AssignedProject.Is(e)));

    [AutoExpressionField]
    public static InitiationRequestEntity? InitiationRequest(this ProgramEntity e) =>
        As.Expression(() => Database.Query<InitiationRequestEntity>().SingleOrDefault(a => a.AssignedProgram.Is(e)));

    [AutoExpressionField]
    public static IQueryable<InitiationRequestEntity> InitiationRequest(this PortfolioEntity e) =>
        As.Expression(() => Database.Query<InitiationRequestEntity>().Where(a => a.Portfolio.Is(e)));
    
    [AutoExpressionField]
    public static decimal Budget(this InitiationRequestEntity e) =>
        As.Expression(() => Database.Query<PlannedBudgetEntity>().Where(b => b.Source.Is(e)).Sum(b => b.BudgetAmount));

    [AutoExpressionField]
    public static IQueryable<InitiationRequestEntity> Projects(this InitiationRequestEntity e) =>
        As.Expression(() => Database.Query<InitiationRequestEntity>().Where(a => a.ParentProgramInitiationRequest.Is(e)));

    [AutoExpressionField]
    public static decimal AllocatedBudget(this InitiationRequestEntity e) =>
        As.Expression(() => e.Type == InitiationRequestType.Program ? e.Projects().Sum(b => b.Budget()) : e.Budget());



    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<InitiationRequestEntity>()
            .WithIndexMList(a => a.EvaluationCriteriaValues, mle => new { mle.Parent, mle.Element.Criteria})
            .WithIndexMList(a => a.EvaluationDimensionScores, mle => new { mle.Parent, mle.Element.Dimension })
            .WithExpressionFrom((ProjectEntity pe)=> pe.InitiationRequest())
            .WithExpressionFrom((ProgramEntity pe) => pe.InitiationRequest())
            .WithExpressionFrom((PortfolioEntity pe) => pe.InitiationRequest())
            .WithExpressionWithParameter(ProjectInitRequestMessage.Dimension, token => DimensionLazy.Value.Keys, (init, criteria) => init.EvaluationDimensionScores.SingleOrDefault(a => a.Dimension.Is(criteria))!.Score, autoExpand: true)
            .WithExpressionWithParameter(ProjectInitRequestMessage.Criteria, token => CriteriaLazy.Value.Keys, (init, criteria) => init.EvaluationCriteriaValues.SingleOrDefault(a => a.Criteria.Is(criteria))!.Value)
            .WithQuery(() => DynamicQueryCore.Auto(
                from e in Database.Query<InitiationRequestEntity>()
                select new
                {
                    Entity = e,
                    e.Id,
                    e.Title,
                    e.Type,
                    Progress = new GoalProgresDTO
                    {
                        Progress = e.Goals().Average(a => a.Progress),
                    },
                    e.Initiator,
                    e.State,
                    e.DateOfRequest,
                    e.Portfolio,
                    e.AssignedProgram,
                    e.TotalScore,
                    Budget = new BudgetDTO { Budget = e.Budget(), Allocated = e.AllocatedBudget() },
                    Shortcuts = e.Id,
                }).ColumnDisplayName(a => a.Progress, () => PortfolioMessage.Progress.NiceToString()));

        InitiationRequestCache = sb.GlobalLazy(() => Database.Query<InitiationRequestEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(InitiationRequestEntity)));
        ProjectLogic.RegisterRetrieveFromCache((Lite<InitiationRequestEntity> ir) => ir.RetrieveFromCache());

        QueryLogic.Expressions.Register((InitiationRequestEntity pir) => pir.Parent())
            .ForceImplementations = new Box<Implementations?>(Implementations.By(typeof(ProjectEntity), typeof(PortfolioEntity)));

        Lite.RegisterLiteModelConstructor((InitiationRequestEntity e) => new ProjectInitiationRequestLiteModel
        {
            Title = e.Title,
            Project = e.AssignedProject,
            Portfolio = e.Portfolio,
            State = e.State,
            TotalScore = e.TotalScore,
            Type = e.Type,
        });

        ProjectInitiationRequestGraph.Register();

        QueryLogic.Expressions.Register((InitiationRequestEntity e) => e.BechtleContacts());
        QueryLogic.Expressions.Register((InitiationRequestEntity e) => e.CustomerContacts());
        QueryLogic.Expressions.Register((InitiationRequestEntity e) => e.SupplierContacts());
        QueryLogic.Expressions.Register((InitiationRequestEntity e) => e.Budget()).Do(p => p.ForceUnit = "€");
        QueryLogic.Expressions.Register((InitiationRequestEntity e) => e.AllocatedBudget()).Do(p => p.ForceUnit = "€");
        QueryLogic.Expressions.Register((InitiationRequestEntity e) => e.Projects());

        CriteriaLazy = sb.GlobalLazy(() => Database.Query<PortfolioEvaluationCriteriaEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
            new InvalidateWith(typeof(PortfolioEvaluationCriteriaEntity)));


        DimensionLazy = sb.GlobalLazy(() => Database.Query<PortfolioEvaluationDimensionEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
            new InvalidateWith(typeof(PortfolioEvaluationDimensionEntity)));

        WordModelLogic.RegisterWordModel<ProjectInitiationRequestWordModel>(null);
    }

    static ResetLazy<FrozenDictionary<Lite<InitiationRequestEntity>, InitiationRequestEntity>> InitiationRequestCache = null!;
    public static InitiationRequestEntity RetrieveFromCache(this Lite<InitiationRequestEntity> initiationRequest)
    {
        return InitiationRequestCache.Value.GetOrThrow(initiationRequest);
    }

    public static void SyncEvaluations(this InitiationRequestEntity req)
    {
        var conf = PortfolioGlobalConfigurationLogic.ConfigurationLazy.Value;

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

            score.Score = values.Any(a => a.weightValue == null) ? null :
                (int)Math.Round(100 * values.Sum(a => a.weightValue!.Value) / (4 * values.Sum(a => a.Weight)));
        }

        req.TotalScore = req.EvaluationDimensionScores.Any(a => a.Score == null) ? null :
            (int)Math.Round(req.EvaluationDimensionScores.Sum(a => a.Score!.Value * confDimension.GetOrThrow(a.Dimension).Weight) / confDimension.Sum(a => a.Value.Weight));

    }
}

public class ProjectInitiationRequestWordModel : WordModel<InitiationRequestEntity>
{
    public ProjectInitiationRequestWordModel(InitiationRequestEntity entity) : base(entity)
    {
    }
}

public class ProjectInitiationRequestGraph : Graph<InitiationRequestEntity, ProjectInitiationRequestState>
{
    public static void Register()
    {
        GetState = f => f.State;

        new Execute(InitiationRequestOperation.Save)
        {
            FromToStates = { 
                (from: ProjectInitiationRequestState.Draft, to: ProjectInitiationRequestState.Draft),
                (from: ProjectInitiationRequestState.InEvaluation, to: ProjectInitiationRequestState.InEvaluation)
            },
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => 
            {
                if (e.State == ProjectInitiationRequestState.InEvaluation)
                    e.SyncEvaluations();
            },
        }.Register();

        new Execute(InitiationRequestOperation.Request)
        {
            FromStates = { ProjectInitiationRequestState.Draft },
            ToStates = { ProjectInitiationRequestState.Requested},
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.Requested;
            },
        }.Register();

        new Execute(InitiationRequestOperation.StartEvaluation)
        {
            FromStates = { ProjectInitiationRequestState.Requested, ProjectInitiationRequestState.Suspended},
            ToStates = { ProjectInitiationRequestState.InEvaluation },
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.InEvaluation;
                e.SyncEvaluations();
            },
        }.Register();

       

        new Execute(InitiationRequestOperation.FinishEvaluation)
        {
            FromStates = { ProjectInitiationRequestState.InEvaluation },
            ToStates = { ProjectInitiationRequestState.EvaluationFinished},
            CanBeModified = true,
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.EvaluationFinished;
            },
        }.Register();

        new Execute(InitiationRequestOperation.Approve)
        {
            FromStates = { ProjectInitiationRequestState.EvaluationFinished},
            ToStates = { ProjectInitiationRequestState.Approved},
            CanBeModified = true,
            Execute = (e, args) =>
            {
                if(e.Type != InitiationRequestType.ProjectInsideProgram)
                {
                    var portfolio = args.GetArg<Lite<PortfolioEntity>>();
                    e.Portfolio = portfolio;
                }
                e.State = ProjectInitiationRequestState.Approved;
            },
        }.Register();

        new Execute(InitiationRequestOperation.Suspend)
        {
            FromStates = { ProjectInitiationRequestState.EvaluationFinished},
            ToStates = { ProjectInitiationRequestState.Suspended },
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.Suspended;
            },
        }.Register();
        
        new Execute(InitiationRequestOperation.Decline)
        {
            FromStates = { ProjectInitiationRequestState.EvaluationFinished},
            ToStates = { ProjectInitiationRequestState.Declined},
            Execute = (e, args) =>
            {
                var rejectCause = args.GetArg<string>();
                e.DeclineReason = rejectCause;
                e.State = ProjectInitiationRequestState.Declined;
            },
        }.Register();

        new Execute(InitiationRequestOperation.Retry)
        {
            FromStates = { ProjectInitiationRequestState.Declined },
            ToStates = { ProjectInitiationRequestState.Draft },
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.Draft;
            },
        }.Register();

        new Execute(InitiationRequestOperation.CreateProgram)
        {
            FromStates = { ProjectInitiationRequestState.Approved },
            ToStates = { ProjectInitiationRequestState.Created },
            CanExecute = e => e.Type == InitiationRequestType.Program ? null : ProjectInitRequestMessage.UseCreateProject.NiceToString(),
            Execute = (e, args) =>
            {
                var program = new ProgramEntity
                {
                    Name = e.Title.Etc(100),
                    Manager = e.Manager,
                    Portfolio = e.Portfolio,
                    AverageDailyRate = 1,
                }
                .SetMixin((DomainTaskMixin t) => t.Prefix, "PRG")
                .Execute(ProgramOperation.Save);

                new ProgramBusinessCaseEntity
                {
                    Program = program.ToLite(),
                    Situation = e.ContextSituation,
                    Assumptions = e.Assumptions,
                    Constraints = e.Constraints,
                }.Execute(ProgramBusinessCaseOperation.Save);

                new ProgramCharterEntity
                {
                    Program = program.ToLite(),
                    Justification = e.ContextSituation,
                    SuccessCriteria = e.SuccessCriteria,
                }.Execute(ProgramCharterOperation.Save);

                Database.Query<MeetingProtocolEntity>().Where(mp => mp.Domain.Is(e)).UnsafeUpdate(mp => mp.Domain, mp => program.ToLite());
                Database.Query<ProtocolPointEntity>().Where(pp => pp.Domain.Is(e)).UnsafeUpdate(pp => pp.Domain, pp => program.ToLite());
                Database.Query<ExternalMemberEntity>().Where(epm => epm.Domain.Is(e)).UnsafeUpdate(epm => epm.Domain, epm => program.ToLite());
                Database.Query<StakeholderEntity>().Where(s => s.Domain.Is(e)).UnsafeUpdate(s => s.Domain, s => program.ToLite());

                e.AssignedProgram = program.ToLite();
                e.State = ProjectInitiationRequestState.Created;
                e.Save();
            },
        }.Register();


        new Execute(InitiationRequestOperation.CreateProject)
        {
            FromStates = { ProjectInitiationRequestState.Approved},
            ToStates = { ProjectInitiationRequestState.Created},
            CanExecute = e => e.Type != InitiationRequestType.Program ? null : ProjectInitRequestMessage.UseCreateProgram.NiceToString(),
            Execute = (e, args) =>
            {
                Lite<ProgramEntity>? parent = null;

                if(e.Type == InitiationRequestType.ProjectInsideProgram) 
                {
                    parent = e.ParentProgramInitiationRequest!.InDB(p => p.AssignedProgram);
                    if (parent == null)
                        throw new InvalidOperationException(ProjectInitRequestMessage.ParentProgramIsNotCreated.NiceToString());
                }

                var phase = args.TryGetArgS<ProjectPhase>();
                var project = new ProjectEntity
                {
                    Name = e.Title.Etc(100),
                    Manager = e.Manager,                    
                    Phase = phase ?? ProjectPhase.Initiating,
                    State = ProjectState.Active,
                };

                if (parent != null)
                    project.Mixin<ProjectPortfolioMixin>().Program = parent;
                else
                    project.Mixin<ProjectPortfolioMixin>().Portfolio = e.Portfolio;

                    project.Mixin<DomainTaskMixin>().Prefix = "TFS";
                project.Mixin<DomainTaskMixin>().WorkLogCommentMandatory = true;

                project.Execute(ProjectOperation.Save);

                new MemberEntity
                {
                    Domain = project.ToLite(),
                    User = UserEntity.Current,
                    Role = ProjectLogic.DefaultPMRole
                }.Execute(MemberOperation.Save);

                var billingScript = new BillingScriptEntity
                {
                    Project = project.ToLite(),
                }.Execute(BillingScriptOperation.Save);

                var column = new ColumnEntity
                {
                    Name = "To Do",
                    Domain = project.ToLite(),
                }.Execute(ColumnOperation.Save);

                var column2 = new ColumnEntity
                {
                    Name = "Done",
                    Domain = project.ToLite(),
                    ArchiveTasksOlderThan = 10,
                }.Execute(ColumnOperation.Save);

                new BoardEntity
                {
                    Name = "Board",
                    Domain = project.ToLite(),
                    Columns = new List<Lite<ColumnEntity>> { column.ToLite(), column2.ToLite() }.ToMList(),
                }.Execute(BoardOperation.Save);

                Database.Query<MeetingProtocolEntity>().Where(mp => mp.Domain.Is(e)).UnsafeUpdate(mp => mp.Domain, mp => project.ToLite());
                Database.Query<ProtocolPointEntity>().Where(pp => pp.Domain.Is(e)).UnsafeUpdate(pp => pp.Domain, pp => project.ToLite());
                Database.Query<ExternalMemberEntity>().Where(epm => epm.Domain.Is(e)).UnsafeUpdate(epm => epm.Domain, epm => project.ToLite());
                Database.Query<StakeholderEntity>().Where(s => s.Domain.Is(e)).UnsafeUpdate(s => s.Domain, s => project.ToLite());

                e.AssignedProject = project.ToLite();
                e.State = ProjectInitiationRequestState.Created;
                e.Save();
            },
        }.Register();

        new Execute(InitiationRequestOperation.SelectProject)
        {
            FromStates = { ProjectInitiationRequestState.Approved},
            ToStates = { ProjectInitiationRequestState.Created},
            Execute = (e, args) =>
            {
                var project = args.GetArg<Lite<ProjectEntity>>();
                Lite<ProgramEntity>? parent = null;

                if (e.Type == InitiationRequestType.ProjectInsideProgram)
                {
                    parent = e.ParentProgramInitiationRequest!.InDB(p => p.AssignedProgram);
                    if (parent == null)
                        throw new InvalidOperationException(ProjectInitRequestMessage.ParentProgramIsNotCreated.NiceToString());
                    
                    if(!parent.Is(project.RetrieveFromCache().Mixin<ProjectPortfolioMixin>().Program))
                        throw new InvalidOperationException(ProjectInitRequestMessage.ParentOfSelectedProjectIsDifferentFrom0.NiceToString(parent.ToString()));
                }

                e.AssignedProject = project;
                e.State = ProjectInitiationRequestState.Created;
                e.Save();
            },
        }.Register();

        new Delete(InitiationRequestOperation.Delete)
        {
            FromStates = { ProjectInitiationRequestState.Draft },
            Delete = (e, _) => { e.Delete(); },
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
