using Meros.Project;

namespace Meros.Portfolio;

public static class ProjectPrioritizationLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectPrioritizationEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Portfolio,
                    e.State
                });

            ProjectPrioritizationGraph.Register();
        }
    }

    public class ProjectPrioritizationGraph : Graph<ProjectPrioritizationEntity, PrioritizationState>
    {
        public static void Register()
        {
            GetState = f => f.State;
            
            new ConstructFrom<PortfolioEntity>(ProjectPrioritizationOperation.PrioritzeProjects)
            {
                ToStates = { PrioritizationState.Created },
                Construct = (portfolio, _) => {
                    var lastCreated = Database.Query<ProjectPrioritizationEntity>().Where(p => p.Portfolio.Is(portfolio) && p.State == PrioritizationState.Created).SingleOrDefault();
                    if (lastCreated != null)
                        return lastCreated;

                    return new ProjectPrioritizationEntity
                    {
                        Portfolio = portfolio.ToLite(),
                        State = PrioritizationState.Created,
                        Projects = portfolio.ProjectInitiationRequests().Select(p => p.ToLite()).ToMList()
                    };
                },
            }.Register();

            new Execute(ProjectPrioritizationOperation.Save)
            {
                FromStates = { PrioritizationState.Created },
                ToStates = { PrioritizationState.Created},
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Execute(ProjectPrioritizationOperation.Approve)
            {
                FromStates = { PrioritizationState.Created },
                ToStates = { PrioritizationState.Approved},
                Execute = (e, _) => 
                { 
                    e.State = PrioritizationState.Approved;
                    e.Save();
                    e.MListElements(a => a.Projects).UnsafeUpdatePart(mle => mle.Element.Entity)
                        .Set(p => p.Priority, mle => mle.RowOrder + 1).Execute();
                },
            }.Register();

            new Execute(ProjectPrioritizationOperation.Decline)
            {
                FromStates = { PrioritizationState.Created },
                ToStates = { PrioritizationState.Declined},
                Execute = (e, args) =>
                {
                    var reason = args.GetArg<string>();
                    e.DeclineComment = reason;
                    e.State = PrioritizationState.Declined;
                    e.Save();
                },
            }.Register();

            new Delete(ProjectPrioritizationOperation.Delete)
            {
                FromStates = { PrioritizationState.Created},
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
