using Meros.Project;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlannedCapacityEntity : Entity
{
    public Lite<OrganizationalUnitEntity> OrganizationalUnit { get; set; }

    [ImplementedBy(typeof(PortfolioEntity), typeof(ProjectInitiationRequestEntity))]
    public Lite<Entity>? Source { get; set; }

    public DateOnly StartDate { get; set; }
    
    public DateOnly EndDate { get; set; }

    [Unit("PD")]
    public int CapacityAmount { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Source} {StartDate.ToShortDateString()} - {EndDate.ToShortDateString()}");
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
    [ImplementedBy(typeof(PortfolioEntity), typeof(ProjectInitiationRequestEntity))]
    public Lite<Entity> Source{ get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    [Unit("Mil.€")]
    public decimal BudgetAmount { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Source} {StartDate.ToShortDateString()} - {EndDate.ToShortDateString()}");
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
