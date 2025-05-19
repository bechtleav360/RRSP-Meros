using Meros.Project;
using Meros.ProjectStatusReport;

namespace Meros.Portfolio;

public static class PortfolioLogic
{
    [AutoExpressionField]
    public static ProjectProgressType? Status(this PortfolioEntity e) =>
        As.Expression(() => e.Projects.Any(p => p.Project.Entity.LastProjectStatusReport() != null) ? (ProjectProgressType?)(int)Math.Round(e.Projects.Average(p => (int)p.Project.Entity.LastProjectStatusReport()!.OverallProgress.Status)) : null);

    [AutoExpressionField]
    public static decimal? Budget(this PortfolioEntity e) =>
        As.Expression(() => e.Projects.Sum(p => p.Project.Entity.LastProjectStatusReport()!.ConsumedCost!.MaxCost));

    [AutoExpressionField]
    public static decimal? Progress(this PortfolioEntity e) =>
        As.Expression(() => e.Projects.Sum(p => p.Project.Entity.LastProjectStatusReport()!.OverallProgress!.Progress * p.Project.Entity.LastProjectStatusReport()!.ConsumedCost!.MaxCost) / e.Budget());

    [AutoExpressionField]
    public static ProjectProgressType? Risk(this PortfolioEntity e) =>
        As.Expression(() => e.Projects.Any(p => p.Project.Entity.LastProjectStatusReport() != null) ? (ProjectProgressType?)(int)Math.Round(e.Projects.Average(p => (int)p.Project.Entity.LastProjectStatusReport()!.RisksAndIssues.Status)) : null);

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<PortfolioEntity>()
                  .WithSave(PortfolioOperation.Save)
                  .WithDelete(PortfolioOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Responsible
                  });

            sb.Include<ProjectCategoryEntity>()
                  .WithSave(ProjectCategoryOperation.Save)
                  .WithDelete(ProjectCategoryOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name
                  });

            sb.Include<PotentialProjectEntity>()
                .WithSave(PotentialProjectOperation.Save)
                .WithDelete(PotentialProjectOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Customer,
                });

            QueryLogic.Queries.Register(PortfolioQuery.PortfolioProjectStatusReports, () =>
                from ms in QueryTimeSeriesLogic.GetDatesInRange(Clock.Now.MonthStart().AddYears(-1), Clock.Now.MonthStart(), TimeSeriesUnit.Month.ToString(), 1)
                from p in Database.Query<PortfolioEntity>()
                from pro in p.Projects
                let lastSR = pro.Project.Entity.StatusReports().Where(a => a.ReportDate < ms.Date.ToDateOnly().AddMonths(1)).OrderByDescending(a=>a.ReportDate).FirstOrDefault()
                select new
                {
                    Entity = lastSR,
                    Portfolio = p,
                    PortfolioProject = pro,
                    Month = ms.Date.ToDateOnly(),
                });

            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Status());
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Budget());
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Progress()).Do(p => p.ForceFormat = "p");
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Risk());
        }
    }
}
