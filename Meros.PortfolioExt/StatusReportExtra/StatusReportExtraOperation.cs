using Meros.Protocol;
using Meros.Risk;

namespace Meros.PortfolioExt.StatusReportExtra;

[AutoInit]
public static class StatusReportExtraOperation
{
    public static readonly ExecuteSymbol<MilestoneEntity> AddMilestoneToProjectStatusReport;
    public static readonly ExecuteSymbol<RiskEntity> AddRiskToProjectStatusReport;
}
