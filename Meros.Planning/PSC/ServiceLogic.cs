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
                    var oldData = e.IsNew ? null : e.InDB(n => new { n.Parent, n.Estimation });
                    var isNew = e.IsNew;
                    e.HandleSave();

                    if (isNew)
                    {
                        if (e.Parent != null)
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
                    }
                    else
                    {
                        if (!oldData!.Parent.Is(e.Parent))
                        {
                            if (oldData.Parent != null)
                            {
                                var val = Database.Query<ProjectServiceEntity>().Where(s => s.Parent.Is(oldData.Parent)).Sum(s => s.Estimation) ?? 0;
                                var op = (ProjectServiceEntity)oldData.Parent.Retrieve();
                                if (op.Estimation != val)
                                {
                                    op.Estimation = val;
                                    op.Save();
                                }
                            }
                        }

                        if (e.Parent != null && (oldData.Estimation != e.Estimation || !e.Parent.Is(oldData.Parent)))
                        {
                            e.Save();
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
                    }
                },
            }.Register();

            new Delete(ProjectServiceOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();

                    if (e.Parent != null)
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
                },
            }.Register();
        }
    }
}
