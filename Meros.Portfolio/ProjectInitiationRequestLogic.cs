using Meros.Project;
using Meros.Project.Customers;
using Meros.Protocol;
using Meros.Stakeholder;
using Meros.Tasks;
using Meros.WorkLogs.Scripts;
using Microsoft.VisualStudio.Services.Common;
using Signum.Authorization;
using Signum.Engine.Sync;
using Signum.Files;
using Signum.Word;
using System.Collections.Frozen;
using System.Runtime.ConstrainedExecution;

namespace Meros.Portfolio;

public static class ProjectInitiationRequestLogic
{
    public static ResetLazy<FrozenDictionary<Lite<PortfolioEvaluationCriteriaEntity>, PortfolioEvaluationCriteriaEntity>> CriteriaLazy = null!;
    public static ResetLazy<FrozenDictionary<Lite<PortfolioEvaluationDimensionEntity>, PortfolioEvaluationDimensionEntity>> DimensionLazy = null!;

    [AutoExpressionField]
    public static Lite<Entity> Parent(this ProjectInitiationRequestEntity pir) => 
        As.Expression(() => (Lite<Entity>?)pir.Program ?? pir.Portfolio!);

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> BechtleContacts(this ProjectInitiationRequestEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Owner.Is(e) && s.ContactGroup == StakeholderContactGroup.Bechtle));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> CustomerContacts(this ProjectInitiationRequestEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Owner.Is(e) && s.ContactGroup == StakeholderContactGroup.Customer));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> SupplierContacts(this ProjectInitiationRequestEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Owner.Is(e) && s.ContactGroup == StakeholderContactGroup.Supplier));

    [AutoExpressionField]
    public static ProjectInitiationRequestEntity? ProjectInitiationRequest(this ProjectEntity e) =>
        As.Expression(() => Database.Query<ProjectInitiationRequestEntity>().SingleOrDefault(a => a.Project.Is(e)));

    [AutoExpressionField]
    public static decimal Budget(this ProjectInitiationRequestEntity e) =>
        As.Expression(() => Database.Query<PlannedBudgetEntity>().Where(b => b.Source.Is(e)).Sum(b => b.BudgetAmount));

    [AutoExpressionField]
    public static IQueryable<ProjectInitiationRequestEntity> Projects(this ProjectInitiationRequestEntity e) =>
        As.Expression(() => Database.Query<ProjectInitiationRequestEntity>().Where(a => a.Program.Is(e)));

    [AutoExpressionField]
    public static decimal AllocatedBudget(this ProjectInitiationRequestEntity e) =>
        As.Expression(() => e.Type == ProjectType.Program ? e.Projects().Sum(b => b.Budget()) : e.Budget());



    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectInitiationRequestEntity>()
                .WithIndexMList(a => a.EvaluationCriteriaValues, mle => new { mle.Parent, mle.Element.Criteria})
                .WithIndexMList(a => a.EvaluationDimensionScores, mle => new { mle.Parent, mle.Element.Dimension })
                .WithExpressionFrom((ProjectEntity pe)=> pe.ProjectInitiationRequest())
                .WithExpressionWithParameter(ProjectInitRequestMessage.Dimension, token => DimensionLazy.Value.Keys, (init, criteria) => init.EvaluationDimensionScores.SingleOrDefault(a => a.Dimension.Is(criteria))!.Score, autoExpand: true)
                .WithExpressionWithParameter(ProjectInitRequestMessage.Criteria, token => CriteriaLazy.Value.Keys, (init, criteria) => init.EvaluationCriteriaValues.SingleOrDefault(a => a.Criteria.Is(criteria))!.Value)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.ProjectTitle,
                    e.Type,
                    Progress = new ObjectivesProgresDTO { 
                        Progress = e.Objective()!.Progress, 
                        HasWarning = (bool?)e.Objective()!.HasWarning(), 
                    },
                    e.Initiator,
                    e.State,
                    e.DateOfRequest,
                    e.Portfolio,
                    e.Program,
                    e.TotalScore,
                    Budget = new BudgetDTO { Budget = e.Budget(), Allocated = e.AllocatedBudget() },
                    Shortcuts = e.Id,
                });

            QueryLogic.Expressions.Register((ProjectInitiationRequestEntity pir) => pir.Parent())
                .ForceImplementations = new Box<Implementations?>(Implementations.By(typeof(ProjectEntity), typeof(PortfolioEntity)));

            Lite.RegisterLiteModelConstructor((ProjectInitiationRequestEntity e) => new ProjectInitiationRequestLiteModel
            {
                ProjectTitle = e.ProjectTitle,
                Project = e.Project,
                Portfolio = e.Portfolio,
                State = e.State,
                TotalScore = e.TotalScore,
                Type = e.Type,
            });

            ProjectInitiationRequestGraph.Register();

            QueryLogic.Expressions.Register((ProjectInitiationRequestEntity e) => e.BechtleContacts());
            QueryLogic.Expressions.Register((ProjectInitiationRequestEntity e) => e.CustomerContacts());
            QueryLogic.Expressions.Register((ProjectInitiationRequestEntity e) => e.SupplierContacts());
            QueryLogic.Expressions.Register((ProjectInitiationRequestEntity e) => e.Budget()).Do(p => p.ForceUnit = "€");
            QueryLogic.Expressions.Register((ProjectInitiationRequestEntity e) => e.AllocatedBudget()).Do(p => p.ForceUnit = "€");
            QueryLogic.Expressions.Register((ProjectInitiationRequestEntity e) => e.Projects());

            CriteriaLazy = sb.GlobalLazy(() => Database.Query<PortfolioEvaluationCriteriaEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
                new InvalidateWith(typeof(PortfolioEvaluationCriteriaEntity)));


            DimensionLazy = sb.GlobalLazy(() => Database.Query<PortfolioEvaluationDimensionEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
                new InvalidateWith(typeof(PortfolioEvaluationDimensionEntity)));

            WordModelLogic.RegisterWordModel<ProjectInitiationRequestWordModel>(null);
        }
    }

    public static void SyncEvaluations(this ProjectInitiationRequestEntity req)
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
                                (ec.Weight * (ec.Reverse ? (4 - (int)ev.Value) : (int)ev.Value)),
                              ec.Weight,
                          }).ToList();

            var score = reqDimensions.GetOrThrow(item.Dimension);

            score.Score = values.Any(a => a.weightValue == null) ? (int?)null :
                (int)Math.Round((100 * values.Sum(a => a.weightValue!.Value)) / (4 * values.Sum(a => a.Weight)));
        }

        req.TotalScore = req.EvaluationDimensionScores.Any(a => a.Score == null) ? null :
            (int)Math.Round(req.EvaluationDimensionScores.Sum(a => a.Score!.Value * confDimension.GetOrThrow(a.Dimension).Weight) / confDimension.Sum(a => a.Value.Weight));

    }
}

public class ProjectInitiationRequestWordModel : WordModel<ProjectInitiationRequestEntity>
{
    public ProjectInitiationRequestWordModel(ProjectInitiationRequestEntity entity) : base(entity)
    {
    }
}

public class ProjectInitiationRequestGraph : Graph<ProjectInitiationRequestEntity, ProjectInitiationRequestState>
{
    public static void Register()
    {
        GetState = f => f.State;

        new Execute(ProjectInitiationRequestOperation.Save)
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

        new Execute(ProjectInitiationRequestOperation.Request)
        {
            FromStates = { ProjectInitiationRequestState.Draft },
            ToStates = { ProjectInitiationRequestState.Requested},
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.Requested;
            },
        }.Register();

        new Execute(ProjectInitiationRequestOperation.StartEvaluation)
        {
            FromStates = { ProjectInitiationRequestState.Requested, ProjectInitiationRequestState.Suspended},
            ToStates = { ProjectInitiationRequestState.InEvaluation },
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.InEvaluation;
                e.SyncEvaluations();
            },
        }.Register();

       

        new Execute(ProjectInitiationRequestOperation.FinishEvaluation)
        {
            FromStates = { ProjectInitiationRequestState.InEvaluation },
            ToStates = { ProjectInitiationRequestState.EvaluationFinished},
            CanBeModified = true,
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.EvaluationFinished;
            },
        }.Register();

        new Execute(ProjectInitiationRequestOperation.Approve)
        {
            FromStates = { ProjectInitiationRequestState.EvaluationFinished},
            ToStates = { ProjectInitiationRequestState.Approved},
            CanBeModified = true,
            Execute = (e, args) =>
            {
                if(e.Type != ProjectType.ProjectInsideProgram)
                {
                    var portfolio = args.GetArg<Lite<PortfolioEntity>>();
                    e.Portfolio = portfolio;
                }
                e.State = ProjectInitiationRequestState.Approved;
            },
        }.Register();

        new Execute(ProjectInitiationRequestOperation.Suspend)
        {
            FromStates = { ProjectInitiationRequestState.EvaluationFinished},
            ToStates = { ProjectInitiationRequestState.Suspended },
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.Suspended;
            },
        }.Register();
        
        new Execute(ProjectInitiationRequestOperation.Decline)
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

        new Execute(ProjectInitiationRequestOperation.Retry)
        {
            FromStates = { ProjectInitiationRequestState.Declined },
            ToStates = { ProjectInitiationRequestState.Draft },
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.Draft;
            },
        }.Register();

        new Execute(ProjectInitiationRequestOperation.CreateProject)
        {
            FromStates = { ProjectInitiationRequestState.Approved},
            ToStates = { ProjectInitiationRequestState.ProjectCreated},
            Execute = (e, args) =>
            {
                Lite<ProjectEntity>? parent = null;

                if(e.Type == ProjectType.ProjectInsideProgram) 
                {
                    parent = e.Program!.InDB(p => p.Project);
                    if (parent == null)
                        throw new InvalidOperationException(ProjectInitRequestMessage.ParentProgramProjectIsNotCreated.NiceToString());
                }

                var phase = args.TryGetArgS<ProjectPhase>();
                var project = new ProjectEntity
                {
                    Name = e.ProjectTitle.Etc(100),
                    Manager = e.ProjectManager,
                    Type = e.Type,
                    Parent = parent,
                    Phase = phase ?? ProjectPhase.Initiating,
                    State = ProjectState.Active,
                };

                project.Mixin<ProjectTaskMixin>().Prefix = "TFS";
                project.Mixin<ProjectTaskMixin>().WorkLogCommentMandatory = true;

                project.Execute(ProjectOperation.Save);

                new ProjectMemberEntity
                {
                    Project = project.ToLite(),
                    User = UserEntity.Current,
                    ProjectAccess = ProjectAccessType.Admin,
                    ProtocolAccess = ProtocolAccess.Write,
                }.Execute(ProjectMemberOperation.Save);

                var billingScript = new BillingScriptEntity
                {
                    Project = project.ToLite(),
                };

                var column = new ColumnEntity
                {
                    Name = "To Do",
                    Project = project.ToLite(),
                }.Execute(ColumnOperation.Save);

                var column2 = new ColumnEntity
                {
                    Name = "Done",
                    Project = project.ToLite(),
                    ArchiveTasksOlderThan = 10,
                }.Execute(ColumnOperation.Save);

                new BoardEntity
                {
                    Name = "Board",
                    Project = project.ToLite(),
                    Columns = new List<Lite<ColumnEntity>> { column.ToLite(), column2.ToLite() }.ToMList(),
                }.Execute(BoardOperation.Save);

                Database.Query<MeetingProtocolEntity>().Where(mp => mp.Project.Is(e)).UnsafeUpdate(mp => mp.Project, mp => project.ToLite());
                Database.Query<ProtocolPointEntity>().Where(pp => pp.Project.Is(e)).UnsafeUpdate(pp => pp.Project, pp => project.ToLite());
                Database.Query<ExternalProjectMemberEntity>().Where(epm => epm.Project.Is(e)).UnsafeUpdate(epm => epm.Project, epm => project.ToLite());
                Database.Query<StakeholderEntity>().Where(s => s.Owner.Is(e)).UnsafeUpdate(s => s.Owner, s => project.ToLite());

                e.Project = project.ToLite();
                e.State = ProjectInitiationRequestState.ProjectCreated;
                e.Save();
            },
        }.Register();

        new Execute(ProjectInitiationRequestOperation.SelectProject)
        {
            FromStates = { ProjectInitiationRequestState.Approved},
            ToStates = { ProjectInitiationRequestState.ProjectCreated},
            Execute = (e, args) =>
            {
                var project = args.GetArg<Lite<ProjectEntity>>();
                Lite<ProjectEntity>? parent = null;

                if (e.Type == ProjectType.ProjectInsideProgram)
                {
                    parent = e.Program!.InDB(p => p.Project);
                    if (parent == null)
                        throw new InvalidOperationException(ProjectInitRequestMessage.ParentProgramProjectIsNotCreated.NiceToString());

                    if(!parent.Is(project.RetrieveFromCache().Parent))
                        throw new InvalidOperationException(ProjectInitRequestMessage.ParentOfSelectedProjectIsDifferentFrom0.NiceToString(parent.ToString()));
                }

                e.Project = project;
                project.InDB().UnsafeUpdatePart(p => p).Set(p => p.Type, p => e.Type).Execute();
                e.State = ProjectInitiationRequestState.ProjectCreated;
                e.Save();
            },
        }.Register();

        new Delete(ProjectInitiationRequestOperation.Delete)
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


public class ObjectivesProgresDTO
{
    public decimal? Progress;
    public bool? HasWarning;
}
