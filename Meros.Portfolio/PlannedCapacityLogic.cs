using Meros.Planning.Base;
using Meros.Project;
using Meros.Risk;

namespace Meros.Portfolio;

public static class PlannedCapacityLogic
{
    [AutoExpressionField]
    public static int Allocated(this PlannedCapacityEntity e) => 
        As.Expression(() => Database.Query<PlannedCapacityEntity>().Where(pc => pc.Parent.Is(e)).Sum(pc => pc.CapacityAmount));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(PlanningRoleEntity), typeof(PlanningRolePlannedCapacityMixin));

            sb.Include<PlannedCapacityEntity>()
                .WithUniqueIndex(c => new { c.Source, c.Role })
                .WithLiteModel(c => new PlannedCapacityLiteModel { Source = c.Source, Role = c.Role })
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Role,
                    e.Source,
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
        }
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
