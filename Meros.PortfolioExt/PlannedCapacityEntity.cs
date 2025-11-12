using Meros.Project;

namespace Meros.PortfolioExt;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class CapacityRoleEntity : Entity
{
    [StringLengthValidator(Max = 100), UniqueIndex]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class CapacityRoleOperation
{
    public static readonly ExecuteSymbol<CapacityRoleEntity> Save;
    public static readonly DeleteSymbol<CapacityRoleEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlannedCapacityEntity : Entity
{
    public Lite<CapacityRoleEntity> Role { get; set; }

    [ImplementedBy(typeof(PortfolioEntity), typeof(ProgramEntity), typeof(ProjectEntity))]
    public Lite<IDomainEntity>? Domain { get; set; }

    public Lite<PlannedCapacityEntity>? Parent { get; set; }

    public DateOnly StartDate { get; set; }
    
    public DateOnly EndDate { get; set; }

    [Unit("PD")]
    public int CapacityAmount { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Role} - {Domain}");
}

[AutoInit]
public static class PlannedCapacityOperation
{
    public static readonly ExecuteSymbol<PlannedCapacityEntity> Save;
    public static readonly DeleteSymbol<PlannedCapacityEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlannedBudgetEntity : Entity
{
    [ImplementedBy(typeof(PortfolioEntity), typeof(ProgramEntity), typeof(ProjectEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    [Unit("€")]
    public decimal BudgetAmount { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Domain} {StartDate.ToShortDateString()} - {EndDate.ToShortDateString()}");
}

[AutoInit]
public static class PlannedBudgetOperation
{
    public static readonly ExecuteSymbol<PlannedBudgetEntity> Save;
    public static readonly DeleteSymbol<PlannedBudgetEntity> Delete;
}

public enum PlannedBudgetMessage
{
    CurrentBudget,
    Budget,
    Allocated
}

public enum PlannedCapacityMessage
{
    TheParentDoesNotHaveAnyPlannedCapacity,
    Allocated,
}

public class PlannedCapacityLiteModel : ModelEntity
{
    public Lite<CapacityRoleEntity> Role { get; set; }

    [ImplementedBy(typeof(PortfolioEntity), typeof(InitiationRequestEntity))]
    public Lite<IDomainEntity>? Source { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Role} - {Source}");
}

public class PlanningRolePlannedCapacityMixin : MixinEntity
{
    PlanningRolePlannedCapacityMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<PlannedCapacityEntity>? Capacity { get; set; }
}
