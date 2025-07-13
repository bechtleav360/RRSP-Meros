using Meros.Project;
using Meros.Protocol;
using Meros.Stakeholder;
using Meros.Tasks;
using Meros.WorkLogs.Scripts;
using Microsoft.VisualStudio.Services.Common;
using Signum.Authorization;
using Signum.Engine.Sync;
using Signum.Word;
using System.Collections.Frozen;
using System.Runtime.ConstrainedExecution;

namespace Meros.Portfolio;

public static class ProjectInitiationRequestLogic
{
    public static ResetLazy<FrozenDictionary<Lite<PortfolioEvaluationCriteriaEntity>, PortfolioEvaluationCriteriaEntity>> CriteriaLazy = null!;
    public static ResetLazy<FrozenDictionary<Lite<PortfolioEvaluationDimensionEntity>, PortfolioEvaluationDimensionEntity>> DimensionLazy = null!;

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> BechtleContacts(this ProjectInitiationRequestEntity e) =>
    As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Project.Is(e) && s.ContactGroup == StakeholderContactGroup.Bechtle));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> CustomerContacts(this ProjectInitiationRequestEntity e) =>
    As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Project.Is(e) && s.ContactGroup == StakeholderContactGroup.Customer));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> SupplierContacts(this ProjectInitiationRequestEntity e) =>
    As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Project.Is(e) && s.ContactGroup == StakeholderContactGroup.Supplier));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectInitiationRequestEntity>()
                .WithIndexMList(a => a.EvaluationCriteriaValues, mle => new { mle.Parent, mle.Element.Criteria})
                .WithIndexMList(a => a.EvaluationDimensionScores, mle => new { mle.Parent, mle.Element.Dimension })
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.ProjectTitle,
                    e.Initiator,
                    e.State,
                    e.DateOfRequest,
                    e.Portfolio,
                    e.TotalScore,
                    Shortcuts = e.Id,
                });

            Lite.RegisterLiteModelConstructor((ProjectInitiationRequestEntity e) => new ProjectInitiationRequestLiteModel
            {
                ProjectTitle = e.ProjectTitle,
                Project = e.Project,
                Portfolio = e.Portfolio,
                State = e.State,
                TotalScore = e.TotalScore,
            });

            ProjectInitiationRequestGraph.Register();

            QueryLogic.Expressions.Register((ProjectInitiationRequestEntity e) => e.BechtleContacts());
            QueryLogic.Expressions.Register((ProjectInitiationRequestEntity e) => e.CustomerContacts());
            QueryLogic.Expressions.Register((ProjectInitiationRequestEntity e) => e.SupplierContacts());

            CriteriaLazy = sb.GlobalLazy(() => Database.Query<PortfolioEvaluationCriteriaEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
                new InvalidateWith(typeof(PortfolioEvaluationCriteriaEntity)));


            DimensionLazy = sb.GlobalLazy(() => Database.Query<PortfolioEvaluationDimensionEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
                new InvalidateWith(typeof(PortfolioEvaluationDimensionEntity)));

            QueryLogic.Expressions.RegisterWithParameter((ProjectInitiationRequestEntity pir, Lite<PortfolioEvaluationCriteriaEntity> criteria) => pir.EvaluationCriteriaValues.SingleOrDefault(a => a.Criteria.Is(criteria))!.Value, "EvalCriterias",  token => CriteriaLazy.Value.Keys);
            QueryLogic.Expressions.RegisterWithParameter((ProjectInitiationRequestEntity pir, Lite<PortfolioEvaluationDimensionEntity> dimension) => pir.EvaluationDimensionScores.SingleOrDefault(a => a.Dimension.Is(dimension))!.Score, "EvalDimensions", token => DimensionLazy.Value.Keys);

            WordModelLogic.RegisterWordModel<ProjectInitiationRequestWordModel>(null);

            sb.Include<ProjectRelationshipEntity>()
                  .WithSave(ProjectRelationshipOperation.Save)
                  .WithDelete(ProjectRelationshipOperation.Delete)
                  .WithUniqueIndex(a => new { a.Project, a.RelatedProject })
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Project,
                      e.RelatedProject
                  });
        }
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
                    SyncEvaluations(e);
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
                SyncEvaluations(e);
            },
        }.Register();

        void SyncEvaluations(ProjectInitiationRequestEntity req)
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

            req.TotalScore = req.EvaluationDimensionScores.Any(a=>a.Score == null ) ? null :
                (int)Math.Round(req.EvaluationDimensionScores.Sum(a=>a.Score!.Value * confDimension.GetOrThrow(a.Dimension).Weight) / confDimension.Sum(a=>a.Value.Weight));

        }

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
                var portfolio = args.GetArg<Lite<PortfolioEntity>>();
                e.Portfolio = portfolio;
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
            Execute = (e, _) =>
            {
                var project = new ProjectEntity
                {
                    Name = e.ProjectTitle,
                    ProjectManager = e.ProjectManager,
                };

                project.Mixin<ProjectTaskMixin>().ProjectPrefix = "TFS";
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
                Database.Query<StakeholderEntity>().Where(s => s.Project.Is(e)).UnsafeUpdate(s => s.Project, s => project.ToLite());

                e.Project = project.ToLite();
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
