using Meros.Project;
using Signum.Authorization.Rules;

namespace Meros.PlanningProject.PSC;

public static class ServiceLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        sb.Include<ServiceEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.UniqID,
                e.RouteId,
                e.Title,
                e.Domain,
            });
        ServiceGraph.Register();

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


        new Graph<IDomainEntity>.Execute(ServiceOperation.ImportServiceTemplate)
        {
            CanExecuteExpression = a => a is PortfolioEntity ? ValidationMessage.Type0NotAllowed.NiceToString(typeof(PortfolioEntity))  : null,
            Execute = (e, _) => 
            {
                var template = Database.Query<ServiceTemplateEntity>().OrderBy(t => t.Route).ToList();
                if(template.Count > 0)
                {
                    var currentServices = Database.Query<ServiceEntity>().Where(s => s.Domain.Is(e)).OrderBy(t => t.Route).ToDictionary(t => t.RouteId!);

                    using (OperationLogic.AllowSave<ServiceEntity>())
                    {

                        foreach (var service in template)
                        {
                            var ps = currentServices.GetOrCreate(service.RouteId!, () =>
                            {
                                return new ServiceEntity
                                {
                                    Domain = e.ToLite(),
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
                    PSCServer.AddIds(typeof(ServiceEntity), e.ToLite(), [null]);
                }
            },
        }.Register();

        DomainRoleLogic.RegisterDomain<ServiceEntity>(ps => ps.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);

        TypeConditionLogic.Register(DomainCondition.Domain_Read, (ServiceTemplateEntity st) => st.Domain != null && st.Domain.Entity.MyMember()!.Role!.Entity.Mixin<DomainRolePlanningMixin>().Planning != AccessLevel.None);
        TypeConditionLogic.Register(DomainCondition.Domain_Write, (ServiceTemplateEntity st) => st.Domain != null && st.Domain.Entity.MyMember()!.Role!.Entity.Mixin<DomainRolePlanningMixin>().Planning >= AccessLevel.Write);
        TypeConditionLogic.Register(DomainCondition.Domain_Admin, (ServiceTemplateEntity st) => st.Domain != null && st.Domain.Entity.MyMember()!.Role!.Entity.Mixin<DomainRolePlanningMixin>().Planning >= AccessLevel.Admin);
    }

    public class ServiceGraph : Graph<ServiceEntity>
    {
        public static void Register()
        {
            new Execute(ServiceOperation.Save)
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
                            var parents = Database.Query<ServiceEntity>().Where(s => !s.Is(e) && s.Domain.Is(e.Domain) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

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
                            var parents = Database.Query<ServiceEntity>().Where(s => s.Domain.Is(e.Domain) && oldData.Parent!.InDB(p => p.RouteId)!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateEstimation(item);
                            }
                        }

                        if (e.Parent != null && (oldData.Estimation != e.Estimation || !e.Parent.Is(oldData.Parent)))
                        {
                            e.Save();
                            var parents = Database.Query<ServiceEntity>().Where(s => !s.Is(e) && s.Domain.Is(e.Domain) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateEstimation(item);
                            }
                        }
                    }
                },
            }.Register();

            new Execute(ServiceOperation.CreateSibling)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<ServiceEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(ServiceOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
                },
            }.Register();

            new Delete(ServiceOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();

                    if (e.Parent != null)
                    {
                        var parents = Database.Query<ServiceEntity>().Where(s => !s.Is(e) && s.Domain.Is(e.Domain) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                        foreach (var item in parents)
                        {
                            UpdateEstimation(item);
                        }
                    }
                },
            }.Register();
        }

        private static void UpdateEstimation(ServiceEntity item)
        {
            var val = Database.Query<ServiceEntity>().Where(s => s.Parent.Is(item)).Sum(s => s.Estimation) ?? 0;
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
                            var parents = Database.Query<ServiceTemplateEntity>().Where(s => !s.Is(e) && s.Domain.Is(e.Domain) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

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
                            var parents = Database.Query<ServiceTemplateEntity>().Where(s => s.Domain.Is(e.Domain) && oldData.Parent!.InDB(p => p.RouteId)!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateEstimation(item);
                            }
                        }

                        if (e.Parent != null && (oldData.Estimation != e.Estimation || !e.Parent.Is(oldData.Parent)))
                        {
                            e.Save();
                            var parents = Database.Query<ServiceTemplateEntity>().Where(s => !s.Is(e) && s.Domain.Is(e.Domain) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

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
                        var parents = Database.Query<ServiceTemplateEntity>().Where(s => !s.Is(e) && s.Domain.Is(e.Domain) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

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
