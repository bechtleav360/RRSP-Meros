namespace Meros.Planning.PSC;

public static class ServiceLogic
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
                    var oldEstimaiton = e.IsNew ? null : e.InDB(n => n.Estimation);
                    var oldParent = e.IsNew ? null : e.InDB(n => n.Parent);
                    e.Save();
                    using (var ec = new EntityCache())
                    {
                        EntityCache.Add(e);
                        RouteFixer.FixRoutes<ProjectServiceEntity>(e.Project);
                    }

                    if (e.Parent != null && (e.IsNew || oldEstimaiton != e.Estimation || !e.Parent.Is(oldParent)))
                    {

                        var parents = Database.Query<ProjectServiceEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                        foreach (var item in parents)
                        {
                            var val = Database.Query<ProjectServiceEntity>().Where(s => s.Parent.Is(item)).Sum(s => s.Estimation);
                            if (val != item.Estimation)
                            {
                                item.Estimation = val;
                                item.Save();
                            }
                        }
                    }

                    if (oldParent != null && !e.Parent.Is(oldParent))
                    {
                        var val = Database.Query<ProjectServiceEntity>().Where(s => s.Parent.Is(oldParent)).Sum(s => s.Estimation) ?? 0;
                        var op = (ProjectServiceEntity)oldParent.Retrieve();
                        if (op.Estimation != val)
                        {
                            op.Estimation = val;
                            op.Save();
                        }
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
