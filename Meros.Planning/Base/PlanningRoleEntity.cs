using Meros.Portfolio;
using Meros.Project;
using Signum.Authorization;

namespace Meros.Planning.Base;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlanningRoleEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    public Lite<PlannedCapacityEntity>? Capacity { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RoleUserEmbedded> Users { get; set; } = [];

    [Unit("PD")]
    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public decimal CapacityPerWeek { get; set; }

    [Unit("PD")]
    public decimal Allocated { get; private set; }
    
    [Unit("PD")]
    public decimal Unallocated { get; private set; }

    protected override void PreSaving(PreSavingContext ctx)
    {
        Allocated = Users.Sum(m => m.AllocatedCapacity);
        Unallocated = CapacityPerWeek - Allocated;

        base.PreSaving(ctx);
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PlanningRoleOperation
{
    public static readonly ExecuteSymbol<PlanningRoleEntity> Save;
    public static readonly ExecuteSymbol<PlanningRoleEntity> UpdateDefaultWeeklyPlan;
    public static readonly DeleteSymbol<PlanningRoleEntity> Delete;
}

public class RoleUserEmbedded : EmbeddedEntity
{
    public Lite<UserEntity> User { get; set; }

    [Unit("PD"), NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public decimal AllocatedCapacity { get; set; }
}

public class UserWeeklyPlanModel : ModelEntity
{
    public Lite<UserEntity> User { get; set; }

    [Unit("PD")]
    public decimal Avialable { get; set; }

    [Unit("PD")]
    public decimal ThisProject { get; set; }

    [Unit("PD")]
    public decimal OtherProjects { get; set; }

    [Unit("PD")]
    public decimal Remained { get; set; }
}

public enum PlanningRoleMessage
{
    [Description("Requires at least {0} persons")]
    RequiresAtLeast0Persons,
    AllocatedCapacityOverwritesCapacityPerWeek,
}
