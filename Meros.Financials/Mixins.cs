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

        return base.PropertyValidation(pi);
    }
}
