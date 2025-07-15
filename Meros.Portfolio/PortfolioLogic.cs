using Meros.Project;
using Meros.ProjectStatusReport;
using Meros.Risk;

namespace Meros.Portfolio;

public static class PortfolioLogic
{
    [AutoExpressionField]
    public static PlannedBudgetEntity? CurrentPlannedBudget(this ProjectInitiationRequestEntity init) => 
        As.Expression(() => Database.Query<PlannedBudgetEntity>().SingleOrDefaultEx(a=>a.Source.Is(init) && a.StartDate <= Clock.Today && Clock.Today < a.EndDate));

    [AutoExpressionField]
    public static PlannedBudgetEntity? CurrentPlannedBudget(this PortfolioEntity portafoli) =>
        As.Expression(() => Database.Query<PlannedBudgetEntity>().SingleOrDefaultEx(a => a.Source.Is(portafoli) && a.StartDate <= Clock.Today && Clock.Today < a.EndDate));

    [AutoExpressionField]
    public static decimal Budget(this PortfolioEntity portafoli) =>
        As.Expression(() => Database.Query<PlannedBudgetEntity>().Where(a => a.Source.Is(portafoli)).Sum(b => b.BudgetAmount));

    [AutoExpressionField]
    public static IQueryable<ProjectInitiationRequestEntity> ProjectInitiationRequests(this PortfolioEntity e) =>
        As.Expression(() => Database.Query<ProjectInitiationRequestEntity>().Where(a => a.Portfolio.Is(e)));

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Projects(this PortfolioEntity e) =>
        As.Expression(() => e.ProjectInitiationRequests().Where(a => a.Project != null).Select(a => a.Project!.Entity));

    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> SubPortfolios(this PortfolioEntity p) =>
        As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.ParentPortfolio.Is(p)));

    [AutoExpressionField]
    public static ProjectProgressType? Status(this PortfolioEntity e) =>
        As.Expression(() => (ProjectProgressType?)(int?)(double?)Math.Round(e.Projects().Where(p => p.LastProjectStatusReport() != null)
            .Average(p => (int)p.LastProjectStatusReport()!.OverallProgress.Status)));

    [AutoExpressionField]
    public static decimal AllocatedBudget(this PortfolioEntity e) =>
        As.Expression(() => e.SubPortfolios().Sum(a=>a.Budget()) + e.ProjectInitiationRequests().Sum(b => b.Budget()));

    [AutoExpressionField]
    public static decimal Consumed(this PortfolioEntity e) =>
        As.Expression(() => e.Projects().Sum(p => p.LastProjectStatusReport()!.ConsumedCost!.ConsumedCost));

    [AutoExpressionField]
    public static decimal Remained(this PortfolioEntity e) =>
        As.Expression(() => e.Budget() - e.Consumed());

    [AutoExpressionField]
    public static decimal? Progress(this PortfolioEntity e) =>
        As.Expression(() => e.Budget() == 0 ? null : e.Projects().Sum(p => p.LastProjectStatusReport()!.OverallProgress!.Progress * p.LastProjectStatusReport()!.ConsumedCost!.MaxCost) / e.Budget()) ;

    [AutoExpressionField]
    public static ProjectProgressType? Risk(this PortfolioEntity e) =>
        As.Expression(() => (ProjectProgressType?)(int?)(double?)Math.Round(e.Projects().Average(p => (int)p.LastProjectStatusReport()!.RisksAndIssues.Status)));

    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> PortfolioAsRisk(this RiskCategoryTableEntity e) =>
    As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.Mixin<ProjectRiskMixin>().RiskManagement!.RiskCategoryTable.Is(e)));

    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> PortfolioAsChance(this RiskCategoryTableEntity e) =>
        As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.Mixin<ProjectRiskMixin>().RiskManagement!.ChanceCategoryTable.Is(e)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(PortfolioEntity), typeof(ProjectRiskMixin));

            sb.Include<PortfolioEntity>()
                  .WithSave(PortfolioOperation.Save)
                  .WithDelete(PortfolioOperation.Delete)
                  .WithUniqueIndexMList(p => p.SteeringCommittee, sc => new { sc.Parent, sc.Element.Member})
                  .WithUniqueIndexMList(p => p.SteeringCommittee, sc => new { sc.Parent, sc.Element.IsManager }, sc => sc.Element.IsManager)
                  .WithUniqueIndexMList(p => p.SteeringCommittee, sc => new { sc.Parent, sc.Element.IsChair}, sc => sc.Element.IsChair)
                  .WithExpressionTo(p => p.ProjectInitiationRequests())
                  .WithExpressionTo(p => p.Projects())
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Responsible,
                      e.ParentPortfolio,
                      e.StartYear,
                      e.EndYear,
                      Budget = new BudgetDTO { Budget = e.Budget(), Allocated = e.AllocatedBudget() },
                  });

            QueryLogic.Expressions.Register((RiskCategoryTableEntity e) => e.PortfolioAsRisk());
            QueryLogic.Expressions.Register((RiskCategoryTableEntity e) => e.PortfolioAsChance());

            sb.Include<KeyResultEntity>()
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Title,
                      e.TargetDate,
                      e.Progress,
                      e.Objective,
                  });

            QueryLogic.Queries.Register(PortfolioQuery.PortfolioProjectStatusReports, () =>
                from ms in QueryTimeSeriesLogic.GetDatesInRange(Clock.Now.MonthStart().AddYears(-1), Clock.Now.MonthStart(), TimeSeriesUnit.Month.ToString(), 1)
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

            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Status());
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Budget()).Do(p => p.ForceUnit = "€");
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.AllocatedBudget()).Do(p => p.ForceUnit = "€");
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Consumed());
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Progress()).Do(p => p.ForceFormat = "p");
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Risk());

            sb.Include<PlannedCapacityEntity>()
                  .WithSave(PlannedCapacityOperation.Save)
                  .WithDelete(PlannedCapacityOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.OrganizationalUnit,
                      e.Source,
                      e.StartDate,
                      e.EndDate,
                      e.CapacityAmount
                  });

            sb.Include<PlannedBudgetEntity>()
              .WithSave(PlannedBudgetOperation.Save)
              .WithDelete(PlannedBudgetOperation.Delete)
              .WithExpressionFrom((PortfolioEntity p) => p.CurrentPlannedBudget(), () => PlannedBudgetMessage.CurrentBudget.NiceToString())
              .WithExpressionFrom((ProjectInitiationRequestEntity r) => r.CurrentPlannedBudget(), () => PlannedBudgetMessage.CurrentBudget.NiceToString())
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
            ProjectInitiationRequestLogic.Start(sb);
            PortfolioApprovalLogic.Start(sb);
            ObjectiveLogic.Start(sb);
        }
    }
}
