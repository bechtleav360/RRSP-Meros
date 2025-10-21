using Meros.Planning.WorkPackage;
using Meros.PortfolioExt;
using Meros.Project;
using Meros.Risk;
using Meros.StatusReport;
using Signum.Authorization;
using Signum.Authorization.Rules;

namespace Meros.PortfolioExt;

public static class PortfolioExtLogic
{
    [AutoExpressionField]
    public static decimal Budget(this PortfolioEntity portafoli) =>
        As.Expression(() => Database.Query<PlannedBudgetEntity>().Where(a => a.Source.Is(portafoli)).Sum(b => b.BudgetAmount));

    [AutoExpressionField]
    public static IQueryable<InitiationRequestEntity> InitiationRequests(this PortfolioEntity e) =>
        As.Expression(() => Database.Query<InitiationRequestEntity>().Where(a => a.Portfolio.Is(e)));

    [AutoExpressionField]
    public static InitiationRequestEntity? InitiationRequest(this IDomainEntity e) =>
        As.Expression(() => Database.Query<InitiationRequestEntity>().SingleOrDefault(a => a.AssignedProgram.Is(e) || a.AssignedProject.Is(e)));

    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> SubPortfolios(this PortfolioEntity p) =>
        As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.ParentPortfolio.Is(p)));

    [AutoExpressionField]
    public static ProgressType? Status(this PortfolioEntity e) =>
        As.Expression(() => (ProgressType?)(int?)(double?)Math.Round(e.Projects().Where(p => p.LastStatusReport() != null)
            .Average(p => (int)p.LastStatusReport()!.OverallProgress.Status)));

    [AutoExpressionField]
    public static decimal AllocatedBudget(this PortfolioEntity e) =>
        As.Expression(() => e.SubPortfolios().Sum(a => a.Budget()) + e.InitiationRequests().Sum(b => b.Budget()));

    [AutoExpressionField]
    public static decimal Consumed(this PortfolioEntity e) =>
        As.Expression(() => e.Projects().Sum(p => p.LastStatusReport()!.ConsumedCost!.ConsumedCost));

    [AutoExpressionField]
    public static decimal Remained(this PortfolioEntity e) =>
        As.Expression(() => e.Budget() - e.Consumed());

    [AutoExpressionField]
    public static decimal? BudgetProgress(this PortfolioEntity e) =>
        As.Expression(() => e.Budget() == 0 ? (decimal?)null : e.Projects().Sum(p => p.LastStatusReport()!.ConsumedCost!.ConsumedCost) / e.Budget());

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

        QueryUtils.RegisterOrderAdapter((GoalProgresDTO e) => e.Progress);
        QueryUtils.RegisterOrderAdapter((BudgetDTO e) => e.Allocated / e.Budget);

        QueryLogic.Expressions.Register((RiskCategoryTableEntity e) => e.PortfolioAsRisk());
        QueryLogic.Expressions.Register((RiskCategoryTableEntity e) => e.PortfolioAsChance());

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



        QueryLogic.Expressions.Register((IDomainEntity e) => e.InitiationRequest());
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
          .WithUniqueIndex(a => new { a.Source, a.Target })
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
        ProgramBusinessCaseLogic.Start(sb);
        ProgramCharterLogic.Start(sb);
    }

    public static void RegisterTypeConditions()
    {
        DomainRoleLogic.RegisterDomain<InitiationRequestEntity>(ir => ir.Portfolio!, dr => dr.Mixin<DomainRolePortfolioExtMixin>().Composition, compile: true);
        DomainRoleLogic.RegisterDomain<ProjectPrioritizationEntity>(ir => ir.Portfolio!, dr => dr.Mixin<DomainRolePortfolioExtMixin>().Composition);

        TypeConditionLogic.Register(DomainCondition.Domain_Read, (PortfolioApprovalEntity pa) => UserEntity.Current.Members().Any(m => m.Role!.Entity.Mixin<DomainRolePortfolioExtMixin>().Composition == AccessLevel.Read));
        TypeConditionLogic.Register(DomainCondition.Domain_Write, (PortfolioApprovalEntity pa) => UserEntity.Current.Members().Any(m => m.Role!.Entity.Mixin<DomainRolePortfolioExtMixin>().Composition == AccessLevel.Write));
        TypeConditionLogic.Register(DomainCondition.Domain_Admin, (PortfolioApprovalEntity pa) => UserEntity.Current.Members().Any(m => m.Role!.Entity.Mixin<DomainRolePortfolioExtMixin>().Composition == AccessLevel.Admin));

        TypeConditionLogic.Register(DomainCondition.Domain_Read, (PortfolioRelationshipEntity pr) => pr.Source.Entity.PolyInCondition(DomainCondition.Domain_Read) && pr.Target.Entity.PolyInCondition(DomainCondition.Domain_Read));
        TypeConditionLogic.Register(DomainCondition.Domain_Write, (PortfolioRelationshipEntity pr) => pr.Source.Entity.PolyInCondition(DomainCondition.Domain_Write) && pr.Target.Entity.PolyInCondition(DomainCondition.Domain_Write));
        TypeConditionLogic.Register(DomainCondition.Domain_Admin, (PortfolioRelationshipEntity pr) => pr.Source.Entity.PolyInCondition(DomainCondition.Domain_Admin) && pr.Target.Entity.PolyInCondition(DomainCondition.Domain_Admin));

        DomainRoleLogic.RegisterDomain<PlannedBudgetEntity>(ir => ir.Source, dr => dr.Mixin<DomainRolePortfolioExtMixin>().Realisation);
        DomainRoleLogic.RegisterDomain<PlannedCapacityEntity>(ir => ir.Source!, dr => dr.Mixin<DomainRolePortfolioExtMixin>().Realisation);
    }

    [AutoExpressionField]
    public static bool PolyInCondition(this Entity entity, TypeConditionSymbol typeConditions) =>
    As.Expression(() =>
    entity is PortfolioEntity ? ((PortfolioEntity)entity).InCondition(typeConditions) :
    entity is ProgramEntity ? ((ProgramEntity)entity).InCondition(typeConditions) :
    entity is ProjectEntity ? ((ProjectEntity)entity).InCondition(typeConditions) :
    entity is InitiationRequestEntity ? ((InitiationRequestEntity)entity).InCondition(typeConditions) :
    false
    );

}
