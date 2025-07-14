using Meros.Project;
using Signum.Utilities.Reflection;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlannedCapacityEntity : Entity
{
    public Lite<OrganizationalUnitEntity> OrganizationalUnit { get; set; }

    public Lite<PortfolioEntity>? Portfolio { get; set; }
    
    public Lite<ProjectInitiationRequestEntity>? ProjectInitiationRequest { get; set; }

    public DateOnly StartDate { get; set; }
    
    public DateOnly EndDate { get; set; }

    [Unit("PD")]
    public int CapacityAmount { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{(Portfolio != null ? Portfolio : ProjectInitiationRequest)} {StartDate.ToShortDateString()} - {EndDate.ToShortDateString()}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Portfolio))
        {
            if(Portfolio != null && ProjectInitiationRequest != null)
                return ValidationMessage._0And1CanNotBeSetAtTheSameTime.NiceToString(pi.NiceName(), ReflectionTools.GetPropertyInfo(() => ProjectInitiationRequest).NiceName());
            if(Portfolio == null && ProjectInitiationRequest == null)
                return ValidationMessage._0Or1ShouldBeSet.NiceToString(pi.NiceName(), ReflectionTools.GetPropertyInfo(() => ProjectInitiationRequest).NiceName());
        }

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class PlannedCapacityOperation
{
    public static readonly ExecuteSymbol<PlannedCapacityEntity> Save;
    public static readonly DeleteSymbol<PlannedCapacityEntity> Delete;
}


[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlannedBudgetEntity : Entity
{
    public Lite<PortfolioEntity>? Portfolio { get; set; }

    public Lite<ProjectInitiationRequestEntity>? ProjectInitiationRequest { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    [Unit("Mil.€")]
    public decimal BudgetAmount { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{(Portfolio != null ? Portfolio : ProjectInitiationRequest)} {StartDate.ToShortDateString()} - {EndDate.ToShortDateString()}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Portfolio))
        {
            if (Portfolio != null && ProjectInitiationRequest != null)
                return ValidationMessage._0And1CanNotBeSetAtTheSameTime.NiceToString(pi.NiceName(), ReflectionTools.GetPropertyInfo(() => ProjectInitiationRequest).NiceName());
            if (Portfolio == null && ProjectInitiationRequest == null)
                return ValidationMessage._0Or1ShouldBeSet.NiceToString(pi.NiceName(), ReflectionTools.GetPropertyInfo(() => ProjectInitiationRequest).NiceName());
        }

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class PlannedBudgetOperation
{
    public static readonly ExecuteSymbol<PlannedBudgetEntity> Save;
    public static readonly DeleteSymbol<PlannedBudgetEntity> Delete;
}
