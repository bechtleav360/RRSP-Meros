using DocumentFormat.OpenXml.Drawing;
using Meros.Project;
using Meros.Project.Customers;
using Signum.API;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Mailing;
using Signum.Utilities.Reflection;
using Signum.Word;
using System.Collections.Frozen;

namespace Meros.Financials;

public static class FinancialsLogic
{
    [AutoExpressionField]
    public static IQueryable<ExpenditureEntity> Expenditures(this RevenueEntity r) =>
        As.Expression(() => Database.Query<ExpenditureEntity>().Where(a => a.Revenue.Is(r)));

    [AutoExpressionField]
    public static IQueryable<RevenueEntity> Revenues(this ProjectEntity p) =>
        As.Expression(() => Database.Query<RevenueEntity>().Where(a => a.Project.Is(p)));

    [AutoExpressionField]
    public static IQueryable<ExpenditureEntity> Expenditures(this ProjectEntity p) =>
        As.Expression(() => Database.Query<ExpenditureEntity>().Where(a => a.Revenue.Entity.Project.Is(p)));

    [AutoExpressionField]
    public static decimal TotalRevenues(this PortfolioEntity p) =>
        As.Expression(() => Database.Query<RevenueEntity>().Where(a => a.Project.Parent().Is(p) || a.Project.Parent()!.Parent().Is(p)).Sum(r => r.Amount));

    [AutoExpressionField]
    public static decimal TotalExpenditures(this PortfolioEntity p) =>
        As.Expression(() => Database.Query<ExpenditureEntity>().Where(a => a.Revenue.Entity.Project.Parent().Is(p) || a.Revenue.Entity.Project.Parent()!.Parent().Is(p)).Sum(x=> x.Amount));

    [AutoExpressionField]
    public static decimal TotalAvailable(this PortfolioEntity e) =>
        As.Expression(() => e.TotalRevenues() - e.TotalExpenditures());

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(DomainRoleEntity), typeof(DomainRoleFinancialMixin));

        sb.Include<CameralisticAllocationEntity>()
            .WithSave(CameralisticAllocationOperation.Save)
            .WithDelete(CameralisticAllocationOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name
            });

        sb.Include<RevenueTypeEntity>()
            .WithSave(RevenueTypeOperation.Save)
            .WithDelete(RevenueTypeOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name
            });

        sb.Include<RevenueEntity>()
            .WithSave(RevenueOperation.Save)
            .WithDelete(RevenueOperation.Delete)
            .WithLiteModel(r => new RevenueLiteModel { Title = r.Title, Project = r.Project, FinancialYear = r.FinancialYear })
            .WithExpressionFrom((ProjectEntity p) => p.Revenues())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.FinancialYear,
                e.Title,
                e.CameralisticAllocation,
                e.Amount,
                e.Type,
                e.Status,
                e.Project,
            });

        sb.Include<ExpenditureEntity>()
            .WithSave(ExpenditureOperation.Save)
            .WithDelete(ExpenditureOperation.Delete)
            .WithExpressionFrom((ProjectEntity p) => p.Expenditures())
            .WithExpressionFrom((RevenueEntity r) => r.Expenditures())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Date,
                e.Amount,
                e.Partner,
                e.Type,
                e.Revenue,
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

        DomainRoleLogic.RegisterDomain<RevenueEntity>(r => r.Project, dr => dr.Mixin<DomainRoleFinancialMixin>().Financial, compile: true);
        DomainRoleLogic.RegisterDomainByParentAndParentOfParent<RevenueEntity>(r => r.Project, dr => dr.Mixin<DomainRoleFinancialMixin>().Financial, compile: true, null);
        DomainRoleLogic.RegisterDomain<ExpenditureEntity>(rt => rt.Revenue.Entity.Project, dr => dr.Mixin<DomainRoleFinancialMixin>().Financial, compile: true, 
            getDomainFunc: e => ((RevenueLiteModel)e.Revenue.Model!).Project);
        DomainRoleLogic.RegisterDomainByParentAndParentOfParent<ExpenditureEntity>(rt => rt.Revenue.Entity.Project, dr => dr.Mixin<DomainRoleFinancialMixin>().Financial, compile: true,
            getDomainFunc: e => ((RevenueLiteModel)e.Revenue.Model!).Project);
        QueryLogic.Expressions.Register((PortfolioEntity p) => p.TotalRevenues(), FinancialMessage.TotalRevenue).Do(p => p.ForceUnit = "€");
        QueryLogic.Expressions.Register((PortfolioEntity p) => p.TotalExpenditures(), FinancialMessage.TotalExpenditure).Do(p => p.ForceUnit = "€");
        QueryLogic.Expressions.Register((PortfolioEntity p) => p.TotalAvailable(), FinancialMessage.TotalAvailable).Do(p => p.ForceUnit = "€");
    }
}
