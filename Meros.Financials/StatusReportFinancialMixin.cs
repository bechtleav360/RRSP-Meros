using Meros.Project;
using Meros.Protocol;
using Meros.StatusReport;

namespace Meros.Financials;

public class StatusReportFinancialMixin : MixinEntity
{
    StatusReportFinancialMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [Unit("€")]
    public decimal? TotalRevenue { get; set; }

    [Unit("€")]
    public decimal? TotalExpenditure { get; set; }

    [AutoExpressionField]
    public decimal? Available => As.Expression(() => TotalRevenue - TotalExpenditure);

    [AutoExpressionField, Format("p")]
    public decimal? UtilizationPercent => As.Expression(() => TotalRevenue != null && TotalRevenue > 0 ? TotalExpenditure / TotalRevenue : (decimal?)null);
}

[AutoInit]
public static class StatusReportFinancialOperation
{
    public static readonly ExecuteSymbol<StatusReportEntity> UpdateFinancialData;
}
