using DocumentFormat.OpenXml.EMMA;
using Meros.Project;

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

            sb.Include<ServiceTemplateEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.RouteId,
                    e.Title,
                });
            ServiceTemplateGraph.Register();


            new Graph<ProjectEntity>.Execute(ProjectServiceOperation.ImportServiceTemplate)
            {
                Execute = (e, _) => 
                {
                    var template = Database.Query<ServiceTemplateEntity>().OrderBy(t => t.Route).ToList();
                    if(template.Count > 0)
                    {

                        var currentServices = Database.Query<ProjectServiceEntity>().Where(s => s.Project.Is(e)).OrderBy(t => t.Route).ToDictionary(t => t.RouteId!);

                        using (OperationLogic.AllowSave<ProjectServiceEntity>())
                        {

                            foreach (var service in template)
                            {
                                var ps = currentServices.GetOrCreate(service.RouteId!, () =>
                                {
                                    return new ProjectServiceEntity
                                    {
                                        Project = e.ToLite(),
                                        Title = service.Title,
                                        Parent = service.Parent == null ? null : currentServices.GetOrThrow(service.RouteId!.Trim('.').BeforeLast(".") + ".", "Parent node not found").ToLite(),
                                    }.SetRoute().Save();
                                });
                                ps.Title = service.Title;
                                ps.Description = service.Description;
                                ps.Estimation = service.Estimation;
                                ps.OtherInformation = service.OtherInformation;
                                ps.Save();
                            }
                        }
                        var pd = (Dictionary<string, List<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, List<string>>());
                        pd.Add($"{TypeLogic.GetCleanName(typeof(ProjectServiceEntity))}{e.Id}", ["Null"]);
                    }
                },
            }.Register();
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
                            e.Save();
                            var parents = Database.Query<ProjectServiceEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateEstimation(item);
                            }
                        }
                    }
                    else
                    {
                        if (oldData!.Parent != null && !oldData!.Parent.Is(e.Parent))
                        {
                            e.Save();
                            var parents = Database.Query<ProjectServiceEntity>().Where(s => s.Project.Is(e.Project) && oldData.Parent!.InDB(p => p.RouteId)!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateEstimation(item);
                            }
                        }

                        if (e.Parent != null && (oldData.Estimation != e.Estimation || !e.Parent.Is(oldData.Parent)))
                        {
                            e.Save();
                            var parents = Database.Query<ProjectServiceEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateEstimation(item);
                            }
                        }
                    }
                },
            }.Register();

            new Execute(ProjectServiceOperation.CreateSibling)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<ProjectServiceEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(ProjectServiceOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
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
                            UpdateEstimation(item);
                        }
                    }
                },
            }.Register();
        }

        private static void UpdateEstimation(ProjectServiceEntity item)
        {
            var val = Database.Query<ProjectServiceEntity>().Where(s => s.Parent.Is(item)).Sum(s => s.Estimation) ?? 0;
            if (val != item.Estimation)
                item.InDB().UnsafeUpdate(s => s.Estimation, s => val);
        }
    }

    public class ServiceTemplateGraph : Graph<ServiceTemplateEntity>
    {
        public static void Register()
        {
            new Execute(ServiceTemplateOperation.Save)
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
                            e.Save();
                            var parents = Database.Query<ServiceTemplateEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateEstimation(item);
                            }
                        }
                    }
                    else
                    {
                        if (oldData!.Parent != null && !oldData!.Parent.Is(e.Parent))
                        {
                            e.Save();
                            var parents = Database.Query<ServiceTemplateEntity>().Where(s => s.Project.Is(e.Project) && oldData.Parent!.InDB(p => p.RouteId)!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateEstimation(item);
                            }
                        }

                        if (e.Parent != null && (oldData.Estimation != e.Estimation || !e.Parent.Is(oldData.Parent)))
                        {
                            e.Save();
                            var parents = Database.Query<ServiceTemplateEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateEstimation(item);
                            }
                        }
                    }
                },
            }.Register();

            new Execute(ServiceTemplateOperation.CreateSibling)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<ServiceTemplateEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(ServiceTemplateOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
                },
            }.Register();

            new Delete(ServiceTemplateOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();

                    if (e.Parent != null)
                    {
                        var parents = Database.Query<ServiceTemplateEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                        foreach (var item in parents)
                        {
                            UpdateEstimation(item);
                        }
                    }
                },
            }.Register();
        }

        private static void UpdateEstimation(ServiceTemplateEntity item)
        {
            var val = Database.Query<ServiceTemplateEntity>().Where(s => s.Parent.Is(item)).Sum(s => s.Estimation) ?? 0;
            if (val != item.Estimation)
                item.InDB().UnsafeUpdate(s => s.Estimation, s => val);
        }

    }
}
