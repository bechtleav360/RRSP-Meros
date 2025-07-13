using DocumentFormat.OpenXml.EMMA;
using Meros.Project;
using Meros.Project.Orders;
using Meros.ProjectStatusReport;
using Meros.Protocol;
using Meros.Risk;
using Meros.Stakeholder;
using Meros.Tasks;
using Meros.WorkLogs.Scripts;
using Signum.Alerts;
using Signum.Authorization;

namespace Meros.Portfolio;

public static class PortfolioLogic
{


    [AutoExpressionField]
    public static IQueryable<ProjectInitiationRequestEntity> ProjectInitiationRequests(this PortfolioEntity e) =>
        As.Expression(() => Database.Query<ProjectInitiationRequestEntity>().Where(a => a.Portfolio.Is(e)));


    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Projects(this PortfolioEntity e) =>
        As.Expression(() => e.ProjectInitiationRequests().Where(a => a.Project != null).Select(a => a.Project!.Entity));

    [AutoExpressionField]
    public static ProjectProgressType? Status(this PortfolioEntity e) =>
        As.Expression(() => (ProjectProgressType?)(int)Math.Round(e.Projects().Average(p => (int)p.LastProjectStatusReport()!.OverallProgress.Status)));

    [AutoExpressionField]
    public static decimal? Budget(this PortfolioEntity e) =>
        As.Expression(() => e.Projects().Sum(p => p.LastProjectStatusReport()!.ConsumedCost!.MaxCost));

    [AutoExpressionField]
    public static decimal Consumed(this PortfolioEntity e) =>
        As.Expression(() => e.Projects().Sum(p => p.LastProjectStatusReport()!.ConsumedCost!.ConsumedCost));

    [AutoExpressionField]
    public static decimal? Remained(this PortfolioEntity e) =>
        As.Expression(() => e.Budget() - e.Consumed());

    [AutoExpressionField]
    public static decimal? Progress(this PortfolioEntity e) =>
        As.Expression(() => e.Budget() == 0 ? null : e.Projects().Sum(p => p.LastProjectStatusReport()!.OverallProgress!.Progress * p.LastProjectStatusReport()!.ConsumedCost!.MaxCost) / e.Budget()) ;

    [AutoExpressionField]
    public static ProjectProgressType? Risk(this PortfolioEntity e) =>
        As.Expression(() => (ProjectProgressType?)(int)Math.Round(e.Projects().Average(p => (int)p.LastProjectStatusReport()!.RisksAndIssues.Status)));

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
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Responsible,
                      e.ParentPortfolio,
                  });

            QueryLogic.Expressions.Register((RiskCategoryTableEntity e) => e.PortfolioAsRisk());
            QueryLogic.Expressions.Register((RiskCategoryTableEntity e) => e.PortfolioAsChance());

            sb.Include<KeyResultEntity>()
                  .WithSave(KeyResultOperation.Save)
                  .WithDelete(KeyResultOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Title,
                      e.TargetDate,
                      e.BaseValue,
                      e.TargetValue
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
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Budget());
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
                      e.Portfolio,
                      e.ProjectInitiationRequest,
                      e.StartDate,
                      e.EndDate,
                      e.CapacityAmount
                  });

            sb.Include<PlannedBudgetEntity>()
              .WithSave(PlannedBudgetOperation.Save)
              .WithDelete(PlannedBudgetOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Portfolio,
                  e.ProjectInitiationRequest,
                  e.StartDate,
                  e.EndDate,
                  e.BudgetAmount
              });

            sb.Include<PortfolioRelationshipEntity>()
              .WithSave(PortfolioRelationshipOperation.Save)
              .WithDelete(PortfolioRelationshipOperation.Delete)
              .WithUniqueIndex(a => new { a.Source, a.Related})
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Source,
                  e.Related
              });

            PortfolioGlobalConfigurationLogic.Start(sb);
            ProjectInitiationRequestLogic.Start(sb);
            PortfolioApprovalLogic.Start(sb);
            ObjectiveLogic.Start(sb);
        }
    }
}
