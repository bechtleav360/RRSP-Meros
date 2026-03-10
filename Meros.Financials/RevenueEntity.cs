using Meros.Project;

namespace Meros.Financials;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RevenueEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    [NumberBetweenValidator(2000, 3000)]
    public int FinancialYear { get; set; }

    [StringLengthValidator(Max = 300), XmlStringValidator]
    public string Title { get; set; }

    public Lite<CameralisticAllocationEntity> CameralisticAllocation { get; set; }

    public Lite<RevenueTypeEntity> Type { get; set; }

    public RevenueStatus Status { get; set; }

    [DecimalsValidator, Unit("€")]
    public decimal Amount { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Title}");
}

[AutoInit]
public static class RevenueOperation
{
    public static readonly ExecuteSymbol<RevenueEntity> Save;
    public static readonly DeleteSymbol<RevenueEntity> Delete;
}

public class RevenueLiteModel : ModelEntity
{
    [NumberBetweenValidator(2000, 3000)]
    public int FinancialYear { get; set; }
    public Lite<ProjectEntity> Project { get; set; }
    [StringLengthValidator(Max = 300), XmlStringValidator]
    public string Title { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Title}");
}


[EntityKind(EntityKind.String, EntityData.Master)]
public class RevenueTypeEntity : Entity
{
    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class RevenueTypeOperation
{
    public static readonly ExecuteSymbol<RevenueTypeEntity> Save;
    public static readonly DeleteSymbol<RevenueTypeEntity> Delete;
}

public enum RevenueStatus
{
    Active,
    Inactive,
}

public enum FinancialMessage
{
    FinanceManagement,
    [Description("Year should be {0}")]
    YearShouldBe0,
    [Description("Is part of {0}")]
    IsPartOf0,
    TotalRevenue,
    [Description("{0} Title")]
    _0Title,
    TotalExpenditure,
    [Description("{0} Bookings")]
    _0Bookings,
    TotalAvailable,
    Utilization,
    OverviewByBudgetTitle
}
