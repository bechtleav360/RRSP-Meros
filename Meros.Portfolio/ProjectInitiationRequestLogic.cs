using Signum.Word;
using System.Collections.Frozen;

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
                .WithIndexMList(a => a.EvaluationCriteria, mle => new { mle.Parent, mle.Element.Criteria})
                .WithIndexMList(a => a.EvaluationDimensionResults, mle => new { mle.Parent, mle.Element.Dimension })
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

            QueryLogic.Expressions.RegisterWithParameter((ProjectInitiationRequestEntity pir, Lite<PortfolioEvaluationCriteriaEntity> criteria) => pir.EvaluationCriteria.SingleOrDefault(a => a.Criteria.Is(criteria))!.Value, "EvalCriterias",  token => CriteriaLazy.Value.Keys);
            QueryLogic.Expressions.RegisterWithParameter((ProjectInitiationRequestEntity pir, Lite<PortfolioEvaluationDimensionEntity> dimension) => pir.EvaluationDimensionResults.SingleOrDefault(a => a.Dimension.Is(dimension)), "EvalDimensions", token => DimensionLazy.Value.Keys);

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
            },
        }.Register();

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
