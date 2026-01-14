using Meros.PortfolioExt.InitiationRequest;
using Meros.Project;
using Meros.Risk;
using Meros.StatusReport;

namespace Meros.PortfolioExt;

public static class PortfolioExtLogic
{
    [AutoExpressionField]
    public static ProgressType? Status(this PortfolioEntity e) =>
        As.Expression(() => (ProgressType?)(int?)(double?)Math.Round(e.Projects().Where(p => p.LastStatusReport() != null)
            .Average(p => (int)p.LastStatusReport()!.OverallProgress.Status)));

    [AutoExpressionField]
    public static ProgressType? Risk(this PortfolioEntity e) =>
        As.Expression(() => (ProgressType?)(int?)(double?)Math.Round(e.Projects().Average(p => (int)p.LastStatusReport()!.RisksAndIssues.Status)));

    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> PortfolioAsRisk(this RiskCategoryTableEntity e) =>
    As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.Mixin<DomainRiskMixin>().RiskManagement!.RiskCategoryTable.Is(e)));

    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> PortfolioAsChance(this RiskCategoryTableEntity e) =>
        As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.Mixin<DomainRiskMixin>().RiskManagement!.ChanceCategoryTable.Is(e)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(PortfolioEntity), typeof(DomainRiskMixin));
        MixinDeclarations.AssertDeclared(typeof(DomainRoleEntity), typeof(DomainRolePortfolioExtMixin));

        QueryUtils.RegisterOrderAdapter((BudgetDTO e) => e.Allocated / e.Budget);

        QueryLogic.Expressions.Register((RiskCategoryTableEntity e) => e.PortfolioAsRisk());
        QueryLogic.Expressions.Register((RiskCategoryTableEntity e) => e.PortfolioAsChance());
        QueryLogic.Expressions.Register((PortfolioEntity e) => e.Risk());

        QueryLogic.Queries.Register(PortfolioQuery.PortfolioProjectStatusReports, () =>
            from ms in QueryTimeSeriesLogic.GetDatesInRange(Clock.Now.MonthStart().AddYears(-1), Clock.Now.MonthStart().AddMonths(1), TimeSeriesUnit.Month.ToString(), 1)
            from p in Database.Query<PortfolioEntity>()
            from pro in p.Projects()
            let lastSR = pro.StatusReports().Where(a => a.ReportDate < ms.Date.ToDateOnly().AddMonths(1)).OrderByDescending(a => a.ReportDate).FirstOrDefault()
            select new
            {
                Entity = lastSR,
                Portfolio = p,
                PortfolioProject = pro,
                Month = ms.Date.ToDateOnly(),
            });
       
        QueryLogic.Expressions.Register((PortfolioEntity e) => e.Status());
    }
}
