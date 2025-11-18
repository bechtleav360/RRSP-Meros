using Meros.Project;
using Meros.Project.Customers;
using Signum.Authorization;
using Signum.Word;

namespace Meros.Financials;

[EntityKind(EntityKind.String, EntityData.Master)]
public class ForecastEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    public int Year { get; set; }

    public ForecastQuarter Quarter { get; set; }

    [DecimalsValidator, Unit("€")]
    public decimal Amount { get; set; }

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
    TotalBudget
}
