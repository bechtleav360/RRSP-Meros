namespace Meros.Planning.PSC;

public class ServiceLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectServiceEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.RouteId,
                    e.Title,
                    e.Project,
                });
            ProjectServiceGraph.Register();

            if (sb.WebServerBuilder != null)
            {
                ServiceServer.Start(sb.WebServerBuilder.WebApplication);
            }
        }
    }

    public class ProjectServiceGraph : Graph<ProjectServiceEntity>
    {
        public static void Register()
        {
            new Execute(ProjectServiceOperation.Save)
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
                        RouteFixer.FixRoutes<ProjectServiceEntity>(e.Project);
                    }
                },
            }.Register();

            new Delete(ProjectServiceOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    Database.Query<ProjectServiceEntity>()
                        .Where(w => w.Project.Is(e.Project) && w.RouteId!.StartsWith(e.RouteId!)).OrderByDescending(w => w.Route)
                        .ToList()
                        .ForEach(w => w.Delete());
                },
            }.Register();
        }
    }
}
