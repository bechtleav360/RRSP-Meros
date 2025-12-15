using Meros.Project;
using Meros.StatusReport;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PortfolioExt.PlannedBudget;

public static class PlannedBudgetLogic
{
    [AutoExpressionField]
    public static decimal Budget(this IDomainEntity domain) =>
    As.Expression(() => Database.Query<PlannedBudgetEntity>().Where(a => a.Domain.Is(domain)).Sum(b => b.BudgetAmount));


    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> SubPortfolios(this PortfolioEntity p) =>
        As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.ParentPortfolio.Is(p)));

    [AutoExpressionField]
    public static decimal AllocatedBudget(this PortfolioEntity e) =>
      As.Expression(() => e.SubPortfolios().Sum(a => a.Budget()) + e.Programs().Sum(b => b.Budget()) + e.Projects().Sum(b => b.Budget()));

    [AutoExpressionField]
    public static decimal Consumed(this PortfolioEntity e) =>
        As.Expression(() => e.Projects().Sum(p => p.LastStatusReport()!.ConsumedCost!.ConsumedCost));

    [AutoExpressionField]
    public static decimal Remained(this PortfolioEntity e) =>
        As.Expression(() => e.Budget() - e.Consumed());

    [AutoExpressionField]
    public static decimal? BudgetProgress(this PortfolioEntity e) =>
        As.Expression(() => e.Budget() == 0 ? (decimal?)null : e.Projects().Sum(p => p.LastStatusReport()!.ConsumedCost!.ConsumedCost) / e.Budget());

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;
        
        sb.Include<PlannedBudgetEntity>()
          .WithSave(PlannedBudgetOperation.Save)
          .WithDelete(PlannedBudgetOperation.Delete)
          .WithQuery(() => e => new
          {
              Entity = e,
              e.Id,
              e.Domain,
              e.StartDate,
              e.EndDate,
              e.BudgetAmount
          });

        QueryLogic.Expressions.Register((IDomainEntity e) => e.Budget()).Do(p => p.ForceUnit = "€");
        QueryLogic.Expressions.Register((PortfolioEntity e) => e.AllocatedBudget()).Do(p => p.ForceUnit = "€");
        QueryLogic.Expressions.Register((PortfolioEntity e) => e.Consumed());
        QueryLogic.Expressions.Register((PortfolioEntity e) => e.BudgetProgress()).Do(p => { p.ForceFormat = "p"; p.ForceUnit = ""; });
        QueryLogic.Expressions.Register((PortfolioEntity e) => e.Risk());

        DomainRoleLogic.RegisterDomain<PlannedBudgetEntity>(ir => ir.Domain, dr => dr.Mixin<DomainRolePortfolioExtMixin>().Realisation);

    }
}
