using Signum.Authorization;
using Signum.UserAssets;

namespace Meros.Project;


public static class PlanningGroupLogic
{
    [AutoExpressionField]
    public static IQueryable<PlanningGroupEntity> PlanningGroups(this UserEntity u) =>
            As.Expression(() => Database.Query<PlanningGroupEntity>().Where(a => a.Users.Contains(u.ToLite())));

    [AutoExpressionField]
    public static IQueryable<PlanningGroupEntity> PlanningGroups(this ProjectEntity u) =>
            As.Expression(() => Database.Query<PlanningGroupEntity>().Where(a => a.Projects.Contains(u.ToLite())));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<PlanningGroupEntity>()
                .WithExpressionFrom((UserEntity u) => u.PlanningGroups())
                .WithExpressionFrom((ProjectEntity p) => p.PlanningGroups())
                .WithSave(PlanningGroupOperation.Save)
                .WithDelete(PlanningGroupOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name
                });

            FilterValueConverter.SpecificConverters.Insert(0, new FirstPlanningGroupValueConverter());
        }
    }
}
