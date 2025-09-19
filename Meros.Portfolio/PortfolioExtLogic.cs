using Meros.Planning;
using Meros.Planning.PSC;
using Meros.Project;
using Meros.Risk;
using Meros.StatusReport;
using Meros.WorkLogs;
using Meros.WorkLogs.Documents;
using Signum.Authorization;
using Signum.Files;
using System.Linq;

namespace Meros.Portfolio;

public static class PortfolioExtLogic
{
    [AutoExpressionField]
    public static decimal Budget(this PortfolioEntity portafoli) =>
        As.Expression(() => Database.Query<PlannedBudgetEntity>().Where(a => a.Source.Is(portafoli)).Sum(b => b.BudgetAmount));

    [AutoExpressionField]
    public static IQueryable<InitiationRequestEntity> ProjectInitiationRequests(this PortfolioEntity e) =>
        As.Expression(() => Database.Query<InitiationRequestEntity>().Where(a => a.Portfolio.Is(e)));

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Projects(this PortfolioEntity e) =>
        As.Expression(() => e.ProjectInitiationRequests().Where(a => a.AssignedProject != null).Select(a => a.AssignedProject!.Entity));

    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> SubPortfolios(this PortfolioEntity p) =>
        As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.ParentPortfolio.Is(p)));

    [AutoExpressionField]
    public static ProgressType? Status(this PortfolioEntity e) =>
        As.Expression(() => (ProgressType?)(int?)(double?)Math.Round(e.Projects().Where(p => p.LastStatusReport() != null)
            .Average(p => (int)p.LastStatusReport()!.OverallProgress.Status)));

    [AutoExpressionField]
    public static decimal AllocatedBudget(this PortfolioEntity e) =>
        As.Expression(() => e.SubPortfolios().Sum(a=>a.Budget()) + e.ProjectInitiationRequests().Sum(b => b.Budget()));

    [AutoExpressionField]
    public static decimal Consumed(this PortfolioEntity e) =>
        As.Expression(() => e.Projects().Sum(p => p.LastStatusReport()!.ConsumedCost!.ConsumedCost));

    [AutoExpressionField]
    public static decimal Remained(this PortfolioEntity e) =>
        As.Expression(() => e.Budget() - e.Consumed());

    [AutoExpressionField]
    public static decimal? BudgetProgress(this PortfolioEntity e) =>
        As.Expression(() => e.Budget() == 0 ? (decimal?)null : e.Projects().Sum(p => p.LastStatusReport()!.ConsumedCost!.ConsumedCost) / e.Budget()) ;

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
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(PortfolioEntity), typeof(DomainRiskMixin));

            QueryUtils.RegisterOrderAdapter((GoalProgresDTO e) => e.Progress);
            QueryUtils.RegisterOrderAdapter((BudgetDTO e) => e.Allocated / e.Budget);

            QueryLogic.Expressions.Register((RiskCategoryTableEntity e) => e.PortfolioAsRisk());
            QueryLogic.Expressions.Register((RiskCategoryTableEntity e) => e.PortfolioAsChance());
            QueryLogic.Expressions.Register((PortfolioEntity p) => p.Projects());

            QueryLogic.Queries.Register(PortfolioQuery.PortfolioProjectStatusReports, () =>
                from ms in QueryTimeSeriesLogic.GetDatesInRange(Clock.Now.MonthStart().AddYears(-1), Clock.Now.MonthStart().AddMonths(1), TimeSeriesUnit.Month.ToString(), 1)
                from p in Database.Query<PortfolioEntity>()
                from pro in p.Projects()
                let lastSR = pro.StatusReports().Where(a => a.ReportDate < ms.Date.ToDateOnly().AddMonths(1)).OrderByDescending(a=>a.ReportDate).FirstOrDefault()
                select new
                {
                    Entity = lastSR,
                    Portfolio = p,
                    PortfolioProject = pro,
                    Month = ms.Date.ToDateOnly(),
                });

            QueryLogic.Queries.Register(PortfolioQuery.Domains, () => DynamicQueryCore.Manual(async (request, descriptions, token) =>
            {
                var portfolios = Database.Query<PortfolioEntity>().Select(p => new DomainInfo
                {
                    Entity = (Lite<IDomainEntity>)p.ToLite(),
                    Parent = p.ParentPortfolio,
                    Name = p.Name,
                    Progress = p.LastStatusReport()!.OverallProgress.Progress,
                    Status = p.LastStatusReport()!.OverallProgress.Status,
                    CompletedGoals = p.CompletedGoals(),
                    StartDate = p.StartYear == null ? null : new DateOnly(p.StartYear.Value, 1, 1), 
                    EndDate = p.EndYear == null ? null : new DateOnly(p.EndYear.Value, 12, 31),
                    Responsible = p.Responsible,
                }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token);

                var programs = Database.Query<ProgramEntity>().Select(p => new DomainInfo
                {
                    Entity = (Lite<IDomainEntity>)p.ToLite(),
                    Parent = p.Portfolio,
                    Name = p.Name,
                    Progress = p.LastStatusReport()!.OverallProgress.Progress,
                    Status = p.LastStatusReport()!.OverallProgress.Status,
                    CompletedGoals = p.CompletedGoals(),
                    StartDate = p.Projects().Min(a => a.PlannedStartDate),
                    EndDate = p.Projects().Max(a => a.PlannedStartDate),
                    Responsible = p.Manager,
                }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token);

                var projects = Database.Query<ProjectEntity>().Select(p => new  DomainInfo
                {
                    Entity = (Lite<IDomainEntity>)p.ToLite(),
                    Parent = p.Mixin<ProjectPortfolioMixin>().Program ?? (Lite<IDomainEntity>)p.Mixin<ProjectPortfolioMixin>().Portfolio!,
                    Name = p.Name,
                    Progress = p.LastStatusReport()!.OverallProgress.Progress,
                    Status = p.LastStatusReport()!.OverallProgress.Status,
                    CompletedGoals = p.CompletedGoals(),
                    StartDate = p.PlannedStartDate,
                    EndDate = p.PlannedEndDate,
                    Responsible = p.Manager,
                }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token);

                return (await portfolios).Concat(await projects).Concat(await programs)
                    .OrderBy(request.Orders)
                    .TryPaginate(request.Pagination);

            })
          .ColumnProperyRoutes(a => a.Parent,
              PropertyRoute.Construct((PortfolioEntity comp) => comp.ParentPortfolio),
              PropertyRoute.Construct((ProgramEntity pro) => pro.Portfolio),
              PropertyRoute.Construct((ProjectEntity prg) => prg.Mixin<ProjectPortfolioMixin>().Program), 
              PropertyRoute.Construct((ProjectEntity prg) => prg.Mixin<ProjectPortfolioMixin>().Portfolio))
           .ColumnProperyRoutes(a => a.Name,
              PropertyRoute.Construct((PortfolioEntity comp) => comp.Name),
              PropertyRoute.Construct((ProjectEntity prj) => prj.Name),
              PropertyRoute.Construct((ProgramEntity prg) => prg.Name))
          .ColumnProperyRoutes(a => a.Progress,
              PropertyRoute.Construct((StatusReportEntity sr) => sr.OverallProgress.Progress))
          .ColumnProperyRoutes(a => a.Status,
              PropertyRoute.Construct((StatusReportEntity sr) => sr.OverallProgress.Status))
          .ColumnProperyRoutes(a => a.CompletedGoals,
              PropertyRoute.Construct((GoalEntity g) => g.Progress))
          .ColumnProperyRoutes(a => a.StartDate,
              PropertyRoute.Construct((PortfolioEntity p) => p.StartYear),
              PropertyRoute.Construct((ProjectEntity prj) => prj.PlannedStartDate))
          .ColumnProperyRoutes(a => a.EndDate,
              PropertyRoute.Construct((PortfolioEntity p) => p.EndYear),
              PropertyRoute.Construct((ProjectEntity prj) => prj.PlannedEndDate))
          .ColumnProperyRoutes(a => a.Responsible,
              PropertyRoute.Construct((PortfolioEntity p) => p.Responsible),
              PropertyRoute.Construct((ProjectEntity prj) => prj.Manager),
              PropertyRoute.Construct((ProgramEntity prj) => prj.Manager))
            , entityImplementations: Implementations.By(typeof(PortfolioEntity), typeof(ProjectEntity), typeof(ProgramEntity)));

            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Status());
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Budget()).Do(p => p.ForceUnit = "€");
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.AllocatedBudget()).Do(p => p.ForceUnit = "€");
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Consumed());
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.BudgetProgress()).Do(p => { p.ForceFormat = "p"; p.ForceUnit = ""; });
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Risk());

            sb.Include<PlannedBudgetEntity>()
              .WithSave(PlannedBudgetOperation.Save)
              .WithDelete(PlannedBudgetOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Source,
                  e.StartDate,
                  e.EndDate,
                  e.BudgetAmount
              });

            sb.Include<PortfolioRelationshipEntity>()
              .WithSave(PortfolioRelationshipOperation.Save)
              .WithDelete(PortfolioRelationshipOperation.Delete)
              .WithUniqueIndex(a => new { a.Source, a.Target})
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Type,
                  e.Source,
                  e.Target,
                  e.Description
              });

            PortfolioGlobalConfigurationLogic.Start(sb);
            InitiationRequestLogic.Start(sb);
            PortfolioApprovalLogic.Start(sb);
            ProjectPrioritizationLogic.Start(sb);
            PlannedCapacityLogic.Start(sb);
            PlanLevelColorConfigLogic.Start(sb);
        }
    }

    [AutoExpressionField]
    public static CompletedGoals CompletedGoals(this IDomainEntity p) => As.Expression(() => new CompletedGoals 
    {
        Completed = p.Goals().Count(a => a.Progress >= 100),
        Total = p.Goals().Count()
    });
}



public class DomainInfo
{
    public Lite<IDomainEntity> Entity;
    public Lite<IDomainEntity>? Parent;
    public string Name;
    public decimal Progress;
    public CompletedGoals CompletedGoals;
    public DateOnly? StartDate;
    public DateOnly? EndDate;
    public Lite<UserEntity>? Responsible;
    public ProgressType Status;
}


public class CompletedGoals
{
    public int Completed;
    public int Total;
}
