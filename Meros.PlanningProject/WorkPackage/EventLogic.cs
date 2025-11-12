using Meros.PlanningProject.PSC;
using Meros.Project;

namespace Meros.PlanningProject.WorkPackage;
public static class EventLogic
{

    [AutoExpressionField]
    public static IQueryable<EventEntity> Events(this ProjectEntity e) =>
        As.Expression(() => Database.Query<EventEntity>().Where(a => a.Project.Is(e)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        sb.Include<EventEntity>()
            .WithUniqueIndex(e => new {e.Project, e.Name })
            .WithExpressionFrom((ProjectEntity p) => p.Events())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Date,
                e.Name,
                e.Project,
                e.Description,
            });

        EventGraph.Register();
    }

    public static void RegisterTypeCondition()
    {
        DomainRoleLogic.RegisterDomain<EventEntity>(e => e.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);

    }

    public class EventGraph : Graph<EventEntity>
    {
        public static void Register()
        {
            new Execute(EventOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Delete(EventOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }

}
