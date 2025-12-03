using Meros.Project;

namespace Meros.PlanningProject.PSC;

public static class DeliverableLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        sb.Include<DeliverableEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.UniqID,
                e.RouteId,
                e.Title,
                e.Domain,
            });
        DeliverableGraph.Register();

        DomainRoleLogic.RegisterDomain<DeliverableEntity>(pd => pd.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
    }

    public class DeliverableGraph : Graph<DeliverableEntity>
    {
        public static void Register()
        {
            new Execute(DeliverableOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.HandleSave();
                },
            }.Register();

            new Execute(DeliverableOperation.CreateSibling)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<DeliverableEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(DeliverableOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
                },
            }.Register();

            new Delete(DeliverableOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();
                },
            }.Register();
        }
    }
}
