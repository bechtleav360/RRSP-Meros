using Signum.Authorization;

namespace Agile360.ProMT;


public static class PlanningGroupLogic
{
    [AutoExpressionField]
    public static IQueryable<PlanningGroupEntity> PlanningGroups(this UserEntity u) =>
            As.Expression(() => Database.Query<PlanningGroupEntity>().Where(a => a.Users.Contains(u.ToLite())));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<PlanningGroupEntity>()
                .WithExpressionFrom((UserEntity u) => u.PlanningGroups())
                .WithSave(PlanningGroupOperation.Save)
                .WithDelete(PlanningGroupOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name
                });
        }
    }
}
