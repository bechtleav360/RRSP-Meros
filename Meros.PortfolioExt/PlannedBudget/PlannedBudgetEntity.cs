using Meros.Project;

namespace Meros.PortfolioExt.PlannedBudget;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlannedBudgetEntity : Entity
{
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
