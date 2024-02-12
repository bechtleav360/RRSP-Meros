using Meros.Project;
using Microsoft.SqlServer.Types;
using Signum.API;

namespace Meros.Planning.PSC;

public static class GoalLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectGoalEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.RouteId,
                    e.Title,
                    e.Project,
                });
            ProjectGoalGraph.Register();

            if (sb.WebServerBuilder != null)
            {
                GoalServer.Start(sb.WebServerBuilder.WebApplication);
            }
        }
    }

    public class ProjectGoalGraph : Graph<ProjectGoalEntity>
    {
        public static void Register()
        {
            new Execute(ProjectGoalOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    if (e.IsNew)
                    {
                        e.SetRoute();
                        e.SetReadonly(w => w.RouteId, e.Route.ToString().RemoveStart(1).Replace("/", "."));
                    }

                    e.Save();
                    using (var ec = new EntityCache())
                    {
                        EntityCache.Add(e);
                        RouteFixer.FixRoutes<ProjectGoalEntity>(e.Project);
                    }
                },
            }.Register();

            new Delete(ProjectGoalOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    Database.Query<ProjectGoalEntity>()
                        .Where(w => w.Project.Is(e.Project) && w.RouteId!.StartsWith(e.RouteId!)).OrderByDescending(w => w.Route)
                        .ToList()
                        .ForEach(w => w.Delete());
                },
            }.Register();
        }
    }
}
