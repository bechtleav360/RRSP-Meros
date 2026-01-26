using Meros.Project.Orders;
using Signum.Authorization;
using Signum.UserAssets;

namespace Meros.Project;


public static class PlanningGroupLogic
{
    [AutoExpressionField]
    public static IQueryable<PlanningGroupEntity> PlanningGroups(this UserEntity u) =>
            As.Expression(() => Database.Query<PlanningGroupEntity>().Where(a => a.Users.Contains(u.ToLite())));

    [AutoExpressionField]
    public static IQueryable<PlanningGroupEntity> PlanningGroups(this IDomainEntity u) =>
            As.Expression(() => Database.Query<PlanningGroupEntity>().Where(a => a.Domains.Contains(u.ToLite())));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<PlanningGroupEntity>()
            .WithExpressionFrom((UserEntity u) => u.PlanningGroups())
            .WithExpressionFrom((IDomainEntity p) => p.PlanningGroups())
            .WithSave(PlanningGroupOperation.Save)
            .WithDelete(PlanningGroupOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name
            });

        FilterValueConverter.SpecificConverters.Insert(0, new FirstPlanningGroupValueConverter());

        DomainRoleLogic.RegisterModuleName(typeof(PlanningGroupLogic), () => typeof(PlanningGroupEntity).NicePluralName());
        DomainRoleLogic.RegisterDomains<PlanningGroupEntity>(pg => pg.Domains, overridePr: PropertyRoute.Construct((PlanningGroupEntity p) => p.Domains[0]));

    }
}
