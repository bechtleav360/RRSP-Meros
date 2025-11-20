using Meros.Project;

namespace Meros.Financials;

[EntityKind(EntityKind.String, EntityData.Master)]
public class ForecastEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }


    [NumberBetweenValidator(2000, 3000)]
    public int Year { get; set; }

    public ForecastQuarter Quarter { get; set; }

    [DecimalsValidator, Unit("€")]
    public decimal Amount { get; set; }

    public DateOnly StartDate { get; set; }

    [Description("End date (not inc)")]
    public DateOnly EndDate { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Year} - {Quarter}: ");
}

public enum ForecastQuarter
{
    FullYear,
    Q1,
    Q2,
    Q3,
    Q4
}

[AutoInit]
public static class ForecastOperation
{
    public static readonly ExecuteSymbol<ForecastEntity> Save;
    public static readonly DeleteSymbol<ForecastEntity> Delete;
}



public enum FinancialsMessage
{
    Financials,
    ApprovedRevenues,
    TotalBudget,
    [Description("You can not mix {0} and {1} for the same year")]
    YouCanNotMix0And1ForTheSameYear,
    CurrentRemainingAmount,
    BudgetDeviation,
    GroupBy,
    ApprovedAmount,
    Info, 
    RevenuesForTheCurrentAndPreviousYears,
    [Description("Proportion of the forecasted expeditures that can still be consumed as of today")]
    ProportionOfTheForecasteExpedituresThatCanStillBeConsumedToday,
}
