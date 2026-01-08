using Meros.Project;

namespace Meros.PortfolioExt;

public class DomainRolePortfolioExtMixin : MixinEntity
{
    DomainRolePortfolioExtMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public AccessLevel Composition { get; set; }
    public AccessLevel Definition { get; set; }
    public AccessLevel Realisation { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        var dr = (DomainRoleEntity)MainEntity;

        if (pi.Name == nameof(Composition) && Composition != AccessLevel.None)
            return dr.CompatibleWith(pi, [typeof(PortfolioEntity), typeof(ProgramEntity)]);

        if (pi.Name == nameof(Definition) && Definition != AccessLevel.None)
            return dr.CompatibleWith(pi, typeof(PortfolioEntity));

        if (pi.Name == nameof(Realisation) && Realisation != AccessLevel.None)
            return dr.CompatibleWith(pi, typeof(PortfolioEntity));

        return base.PropertyValidation(pi);
    }
}
