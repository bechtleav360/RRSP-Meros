using Meros.PlanningProject.Base;
using Meros.Project;

namespace Meros.PortfolioExt.PlannedCapacity;

public static class PlannedCapacityLogic
{
    [AutoExpressionField]
    public static int Allocated(this PlannedCapacityEntity e) => 
        As.Expression(() => Database.Query<PlannedCapacityEntity>().Where(pc => pc.Parent.Is(e)).Sum(pc => pc.CapacityAmount));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(PlanningRoleEntity), typeof(PlanningRolePlannedCapacityMixin));

        sb.Include<PlannedCapacityEntity>()
            .WithUniqueIndex(c => new { c.Domain, c.Role })
            .WithLiteModel(c => new PlannedCapacityLiteModel { Source = c.Domain, Role = c.Role })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Role,
                e.Domain,
                e.StartDate,
                e.EndDate,
                e.CapacityAmount
            });

        PlannedCapacityGraph.Register();

        QueryLogic.Expressions.Register((PlannedCapacityEntity pc) => pc.Allocated(), PlannedCapacityMessage.Allocated).Do(p => p.ForceUnit = "PD");

        sb.Include<CapacityRoleEntity>()
            .WithSave(CapacityRoleOperation.Save)
            .WithDelete(CapacityRoleOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
            });


        DomainRoleLogic.RegisterDomain<PlannedCapacityEntity>(ir => ir.Domain!, dr => dr.Mixin<DomainRolePortfolioExtMixin>().Realisation);
    }
}

public class PlannedCapacityGraph : Graph<PlannedCapacityEntity>
{
    public static void Register()
    {
        new Execute(PlannedCapacityOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => { },
        }.Register();

        new Delete(PlannedCapacityOperation.Delete)
        {
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}
