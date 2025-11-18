using Meros.Project;
using Meros.Project.Customers;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Mailing;
using Signum.Word;

namespace Meros.Financials;

public static class FinancialsLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(DomainRoleEntity), typeof(DomainRoleFinancialMixin));

        MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(ProjectFinancialMixin));

        sb.Include<RevenueEntity>()
            .WithSave(RevenueOperation.Save)
            .WithDelete(RevenueOperation.Delete)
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

        sb.Include<ExpeditureEntity>()
            .WithSave(ExpeditureOperation.Save)
            .WithDelete(ExpeditureOperation.Delete)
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


        sb.Include<ExpeditureTypeEntity>()
            .WithSave(ExpeditureTypeOperation.Save)
            .WithDelete(ExpeditureTypeOperation.Delete)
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
            .WithSave(ForecastOperation.Save)
            .WithDelete(ForecastOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Year,
                e.Quarter,
                e.Amount,
                e.Project,
            });
    }

    public static void RegisterTypeConditions()
    {
        DomainRoleLogic.RegisterDomain<RevenueEntity>(r => r.Project, dr => dr.Mixin<DomainRoleFinancialMixin>().Financial);
        DomainRoleLogic.RegisterDomain<ExpeditureEntity>(rt => rt.Project, dr => dr.Mixin<DomainRoleFinancialMixin>().Financial);
        DomainRoleLogic.RegisterDomain<ForecastEntity>(rt => rt.Project, dr => dr.Mixin<DomainRoleFinancialMixin>().Financial);
        //DomainRoleLogic.RegisterDomain<ContractualPartnerEntity>(rt => rt.Project, dr => dr.Mixin<DomainRoleFinancialMixin>().Financial);
    }

}
