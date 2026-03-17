using DocumentFormat.OpenXml.Drawing;
using Meros.Project;
using Meros.Project.Customers;
using Meros.Project.Portfolio;
using Meros.StatusReport;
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

    // Unified expressions for all domain types (Project, Program, Portfolio)
    [AutoExpressionField]
    public static IQueryable<RevenueEntity> Revenues(this IDomainEntity d) =>
        As.Expression(() => Database.Query<RevenueEntity>()
            .Where(r => r.Project.Is(d) || r.Project.Parent().Is(d) || r.Project.Parent()!.Parent().Is(d)));

    [AutoExpressionField]
    public static IQueryable<ExpenditureEntity> Expenditures(this IDomainEntity d) =>
        As.Expression(() => Database.Query<ExpenditureEntity>()
            .Where(ex => ex.Revenue.Entity.Project.Is(d) || 
                         ex.Revenue.Entity.Project.Parent().Is(d) || 
                         ex.Revenue.Entity.Project.Parent()!.Parent().Is(d)));

    [AutoExpressionField]
    public static decimal TotalRevenues(this IDomainEntity d) =>
        As.Expression(() => d.Revenues().Sum(r => r.Amount));

    [AutoExpressionField]
    public static decimal TotalExpenditures(this IDomainEntity d) =>
        As.Expression(() => d.Expenditures().Sum(ex => ex.Amount));

    [AutoExpressionField]
    public static decimal TotalAvailable(this IDomainEntity d) =>
        As.Expression(() => d.TotalRevenues() - d.TotalExpenditures());

    public class FinancialInfoDTO
    {
        public decimal TotalRevenue;
        public decimal TotalExpenditure;
    }

    [AutoExpressionField]
    public static FinancialInfoDTO FinancialInfo(this IDomainEntity entity) => 
        As.Expression(() => new FinancialInfoDTO
        {
            TotalRevenue = entity.TotalRevenues(),
            TotalExpenditure = entity.TotalExpenditures()
        });

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(StatusReportEntity), typeof(StatusReportFinancialMixin));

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

        QueryLogic.Expressions.Register((IDomainEntity d) => d.Revenues());
        QueryLogic.Expressions.Register((IDomainEntity d) => d.Expenditures());
        QueryLogic.Expressions.Register((IDomainEntity d) => d.TotalRevenues(), FinancialMessage.TotalRevenue).Do(p => { p.ForceUnit = "€"; p.ForceFormat = "K1"; } );
        QueryLogic.Expressions.Register((IDomainEntity d) => d.TotalExpenditures(), FinancialMessage.TotalExpenditure).Do(p => { p.ForceUnit = "€"; p.ForceFormat = "K1"; });
        QueryLogic.Expressions.Register((IDomainEntity d) => d.TotalAvailable(), FinancialMessage.TotalAvailable).Do(p => { p.ForceUnit = "€"; p.ForceFormat = "K1"; });
        QueryLogic.Expressions.Register((IDomainEntity d) => d.FinancialInfo());

        QueryUtils.RegisterOrderAdapter((FinancialInfoDTO fi) => fi.TotalRevenue == 0 ? -1 : (decimal)fi.TotalExpenditure / fi.TotalRevenue + fi.TotalRevenue * 0.0001m);

        StatusReportFinancialExcelExtension.RegisterExcelExtension();

        sb.Schema.EntityEvents<StatusReportEntity>().Saving += StatusReport_Saving;

        new Graph<StatusReportEntity>.Execute(StatusReportFinancialOperation.UpdateFinancialData)
        {
            Execute = (e, _) => 
            { 
                e.Mixin<StatusReportFinancialMixin>().TotalRevenue = e.Domain.RetrieveFromCache().TotalRevenues();
                e.Mixin<StatusReportFinancialMixin>().TotalExpenditure = e.Domain.RetrieveFromCache().TotalExpenditures();
            },
        }.Register();
        
        DomainRoleLogic.RegisterModuleName(typeof(FinancialsLogic), () => FinancialMessage.FinanceManagement.NiceToString());
        DomainRoleLogic.RegisterDomain<RevenueEntity>(r => r.Project, compile: true);
        DomainRoleLogic.RegisterDomainByParentAndParentOfParent<RevenueEntity>(r => r.Project, compile: true, null);
        DomainRoleLogic.RegisterDomain<ExpenditureEntity>(rt => rt.Revenue.Entity.Project, compile: true, getDomainFunc: e => ((RevenueLiteModel)e.Revenue.Model!).Project);
        DomainRoleLogic.RegisterDomainByParentAndParentOfParent<ExpenditureEntity>(rt => rt.Revenue.Entity.Project, compile: true, getDomainFunc: e => ((RevenueLiteModel)e.Revenue.Model!).Project);       
    }

    private static void StatusReport_Saving(StatusReportEntity e)
    {
        if (!e.IsNew)
            return;

        var domain = e.Domain.RetrieveFromCache();

        var mixin = e.Mixin<StatusReportFinancialMixin>();
        var totalRevenue = domain.TotalRevenues();
        var totalExpenditure = domain.TotalExpenditures();

        mixin.TotalRevenue = totalRevenue == 0 ? null : totalRevenue;
        mixin.TotalExpenditure = totalExpenditure == 0 ? null : totalExpenditure;
    }
}
