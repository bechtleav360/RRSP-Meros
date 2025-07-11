using Signum.Engine.Sync;
using Signum.Word;
using System.Collections.Frozen;
using System.Runtime.ConstrainedExecution;

namespace Meros.Portfolio;

public static class ProjectInitiationRequestLogic
{
    public static ResetLazy<FrozenDictionary<Lite<PortfolioEvaluationCriteriaEntity>, PortfolioEvaluationCriteriaEntity>> CriteriaLazy = null!;
    public static ResetLazy<FrozenDictionary<Lite<PortfolioEvaluationDimensionEntity>, PortfolioEvaluationDimensionEntity>> DimensionLazy = null!;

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
                });

            ProjectInitiationRequestGraph.Register();

            CriteriaLazy = sb.GlobalLazy(() => Database.Query<PortfolioEvaluationCriteriaEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
                new InvalidateWith(typeof(PortfolioEvaluationCriteriaEntity)));


            DimensionLazy = sb.GlobalLazy(() => Database.Query<PortfolioEvaluationDimensionEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
                new InvalidateWith(typeof(PortfolioEvaluationDimensionEntity)));

            QueryLogic.Expressions.RegisterWithParameter((ProjectInitiationRequestEntity pir, Lite<PortfolioEvaluationCriteriaEntity> criteria) => pir.EvaluationCriteriaValues.SingleOrDefault(a => a.Criteria.Is(criteria))!.Value, "EvalCriterias",  token => CriteriaLazy.Value.Keys);
            QueryLogic.Expressions.RegisterWithParameter((ProjectInitiationRequestEntity pir, Lite<PortfolioEvaluationDimensionEntity> dimension) => pir.EvaluationDimensionScores.SingleOrDefault(a => a.Dimension.Is(dimension)), "EvalDimensions", token => DimensionLazy.Value.Keys);

            WordModelLogic.RegisterWordModel<ProjectInitiationRequestWordModel>(null);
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
            FromStates = { ProjectInitiationRequestState.Requested},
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
                          Value = null,
                      });
                  },
                  removeOld: (k, o) =>
                  {
                      req.EvaluationCriteriaValues.Remove(o);
                  },
                  merge: null);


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
                                  value = ev.Value == null ? (decimal?)null : 
                                    (ec.Weight * (ec.Reverse ? (4 - (int)ev.Value) : (int)ev.Value)),
                                  ec.Weight,
                              }).ToList();

                var score = reqDimensions.GetOrThrow(item.Dimension);

                score.Score = values.Any(a => a.value == null) ? (int?)null : (int)Math.Round(100 * values.Sum(a => a.value!.Value) / 4 * values.Sum(a => a.Weight));
            }
        }

        new Execute(ProjectInitiationRequestOperation.Approve)
        {
            FromStates = { ProjectInitiationRequestState.Requested},
            ToStates = { ProjectInitiationRequestState.Approved},
            Execute = (e, _) =>
            {
                e.State = ProjectInitiationRequestState.Approved;
            },
        }.Register();

     

        new Execute(ProjectInitiationRequestOperation.Decline)
        {
            FromStates = { ProjectInitiationRequestState.Requested },
            ToStates = { ProjectInitiationRequestState.Declined},
            Execute = (e, args) =>
            {
                var rejectCause = args.GetArg<string>();
                e.RejectReason = rejectCause;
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

        new Delete(ProjectInitiationRequestOperation.Delete)
        {
            FromStates = { ProjectInitiationRequestState.Draft },
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}
