using Meros.PlanningProject.WorkPackage;
using Meros.Project;

namespace Meros.PlanningProject.PSC;

public static class ConstraintLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        sb.Include<ConstraintEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.UniqID,
                e.RouteId,
                e.Title,
                e.Domain,
            });
        ProjectConstrainGraph.Register();

        DomainRoleLogic.RegisterDomain<ConstraintEntity>(pc => pc.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);

    }

    public class ProjectConstrainGraph : Graph<ConstraintEntity>
    {
        public static void Register()
        {
            new Execute(ConstraintOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.HandleSave();

                    if (e.IsEvent && e.Event == null)
                    {
                        using (OperationLogic.AllowSave<EventEntity>())
                        {
                            var prjEvent = new EventEntity
                            {
                                Project = (Lite<ProjectEntity>)e.Domain,
                                Date = e.EventDate!.Value,
                                Name = e.Title.Trim(),
                                Description = e.Description,
                            }.Save();
                            e.Event= prjEvent.ToLite();
                            e.Save();
                        }
                    }

                    if (!e.IsEvent && e.Event != null)
                    {
                        e.Event = null;
                        e.Save();
                    }
                },
            }.Register();

            new Execute(ConstraintOperation.CreateSibling)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<ConstraintEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(ConstraintOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
                },
            }.Register();

            new Delete(ConstraintOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();
                },
            }.Register();
        }
    }
}
