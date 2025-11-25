using DocumentFormat.OpenXml.Drawing;
using Meros.Project;
using Meros.Project.Customers;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Mailing;
using Signum.Utilities.Reflection;
using Signum.Word;

namespace Meros.Financials;

public static class FinancialsLogic
{
    [AutoExpressionField]
    public static decimal CurrentRemainingAmount(this ForecastEntity entity) => As.Expression(() =>
       Clock.Today < entity.StartDate ? entity.Amount : 
       entity.EndDate <= Clock.Today ? 0 : 
       entity.Amount * (decimal)Clock.Today.DaysTo(entity.EndDate) / (decimal)entity.StartDate.DaysTo(entity.EndDate));


    [AutoExpressionField]
    public static decimal ApprovedAmount(this RevenueEntity entity) => As.Expression(() => Clock.Today.Year < entity.Year ? 0 : entity.Amount);

    [AutoExpressionField]
    public static decimal BudgetReserve(this RevenueEntity entity) => As.Expression(() => entity.ApprovedAmount() * entity.Project.Entity.Mixin<ProjectFinancialMixin>().BudgetReserve);

    [AutoExpressionField]
    public static decimal EmergencyReserve(this RevenueEntity entity) => As.Expression(() => entity.ApprovedAmount() * entity.Project.Entity.Mixin<ProjectFinancialMixin>().EmergencyReserve);

    [AutoExpressionField]
    public static decimal TotalBudget(this RevenueEntity entity) => As.Expression(() => entity.ApprovedAmount() * (1 - entity.Project.Entity.Mixin<ProjectFinancialMixin>().BudgetReserve - entity.Project.Entity.Mixin<ProjectFinancialMixin>().EmergencyReserve));

    [AutoExpressionField]
    public static IQueryable<RevenueEntity> Revenues(this ProjectEntity p) =>
        As.Expression(() => Database.Query<RevenueEntity>().Where(a => a.Project.Is(p)));

    [AutoExpressionField]
    public static IQueryable<ExpenditureEntity> Expenditures(this ProjectEntity p) =>
        As.Expression(() => Database.Query<ExpenditureEntity>().Where(a => a.Project.Is(p)));

    [AutoExpressionField]
    public static IQueryable<ForecastEntity> Forecasts(this ProjectEntity p) =>
        As.Expression(() => Database.Query<ForecastEntity>().Where(a => a.Project.Is(p)));


    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(DomainRoleEntity), typeof(DomainRoleFinancialMixin));

        MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(ProjectFinancialMixin));

        sb.Include<RevenueEntity>()
            .WithSave(RevenueOperation.Save)
            .WithDelete(RevenueOperation.Delete)
            .WithExpressionFrom((ProjectEntity p) => p.Revenues())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Year,
                e.Chapter,
                e.Title,
                e.Amount,
                e.IsTransferable,
                e.EUCoFounding,
                e.Project,
            });

        QueryLogic.Expressions.Register((RevenueEntity e) => e.ApprovedAmount(), FinancialsMessage.ApprovedAmount);
        QueryLogic.Expressions.Register((RevenueEntity e) => e.BudgetReserve(), () => ReflectionTools.GetPropertyInfo((ProjectFinancialMixin a) => a.BudgetReserve).NiceName());
        QueryLogic.Expressions.Register((RevenueEntity e) => e.EmergencyReserve(), () => ReflectionTools.GetPropertyInfo((ProjectFinancialMixin a) => a.EmergencyReserve).NiceName());
        QueryLogic.Expressions.Register((RevenueEntity e) => e.TotalBudget(), FinancialsMessage.TotalBudget);

        sb.Include<ExpenditureEntity>()
            .WithSave(ExpenditureOperation.Save)
            .WithDelete(ExpenditureOperation.Delete)
            .WithExpressionFrom((ProjectEntity p) => p.Expenditures())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Date,
                e.Amount,
                e.Partner,
                e.Type,
                e.State,
                e.Project,
            });


        sb.Include<ExpenditureTypeEntity>()
            .WithSave(ExpenditureTypeOperation.Save)
            .WithDelete(ExpenditureTypeOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name
            });


        sb.Include<ContractualPartnerEntity>()
            .WithSave(ContractualPartnerOperation.Save)
            .WithDelete(ContractualPartnerOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.EMail,
            });

        sb.Include<ForecastEntity>()
            .WithUniqueIndex(a => new { a.Project, a.Year, a.Quarter })
            .WithExpressionFrom((ProjectEntity p) => p.Forecasts())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Year,
                e.Quarter,
                e.Amount,
                
                e.Project,
            });

        QueryLogic.Expressions.Register((ForecastEntity fc) => fc.CurrentRemainingAmount(), FinancialsMessage.CurrentRemainingAmount);

        ForeacastGraph.Register();

    }

    public static void RegisterTypeConditions()
    {
        DomainRoleLogic.RegisterDomain<RevenueEntity>(r => r.Project, dr => dr.Mixin<DomainRoleFinancialMixin>().Financial);
        DomainRoleLogic.RegisterDomain<ExpenditureEntity>(rt => rt.Project, dr => dr.Mixin<DomainRoleFinancialMixin>().Financial);
        DomainRoleLogic.RegisterDomain<ForecastEntity>(rt => rt.Project, dr => dr.Mixin<DomainRoleFinancialMixin>().Financial);
        //DomainRoleLogic.RegisterDomain<ContractualPartnerEntity>(rt => rt.Project, dr => dr.Mixin<DomainRoleFinancialMixin>().Financial);
    }
}

public class ForeacastGraph : Graph<ForecastEntity>
{
    public static void Register()
    {
        new Execute(ForecastOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) =>
            {
                var already = Database.Query<ForecastEntity>().Where(o => o.Project.Is(e.Project) && o.Year == e.Year && !o.Is(e)).Select(a => a.Quarter).ToList();

                if (e.Quarter == ForecastQuarter.FullYear && already.Any(a => a != ForecastQuarter.FullYear))
                    throw new ApplicationException(FinancialsMessage.YouCanNotMix0And1ForTheSameYear.NiceToString(e.Quarter.NiceToString(), already.CommaAnd(a => a.NiceToString())));


                (e.StartDate, e.EndDate) = e.Quarter switch
                {
                    ForecastQuarter.FullYear => (new DateOnly(e.Year, 1, 1), new DateOnly(e.Year + 1, 1, 1)),
                    ForecastQuarter.Q1 => (new DateOnly(e.Year, 1, 1), new DateOnly(e.Year, 4, 1)),
                    ForecastQuarter.Q2 => (new DateOnly(e.Year, 4, 1), new DateOnly(e.Year, 7, 1)),
                    ForecastQuarter.Q3 => (new DateOnly(e.Year, 7, 1), new DateOnly(e.Year, 10, 1)),
                    ForecastQuarter.Q4 => (new DateOnly(e.Year, 10, 1), new DateOnly(e.Year + 1, 1, 1)),
                    _ => throw new UnexpectedValueException(e.Quarter)
                };
            },
        }.Register();

        new Delete(ForecastOperation.Delete)
        {
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}
