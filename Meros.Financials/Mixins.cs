using Meros.Project;
using Meros.Project.Orders;

namespace Meros.Financials;

public class DomainRoleFinancialMixin : MixinEntity
{
    DomainRoleFinancialMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public AccessLevel Financial { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        var dr = (DomainRoleEntity)MainEntity;

        if (pi.Name == nameof(Financial) && Financial != AccessLevel.None)
            return dr.CompatibleWith(pi, (ForecastEntity r) => r.Project);

        return base.PropertyValidation(pi);
    }
}

public class ProjectFinancialMixin : MixinEntity
{
    ProjectFinancialMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [Format("p"), DecimalsValidator(4)]
    public decimal BudgetReserve { get; set; } = 0.05m;

    [Format("p"), DecimalsValidator(4)]
    public decimal EmergencyReserve { get; set; } = 0.05m;
}
