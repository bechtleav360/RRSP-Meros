using Meros.Project;

namespace Meros.Financials;

[EntityKind(EntityKind.String, EntityData.Master)]
public class ExpeditureEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    public DateOnly Date { get; set; }

    public Lite<ContractualPartnerEntity> Partner { get; set; }

    public Lite<ExpeditureTypeEntity> Type { get; set; }

    [DecimalsValidator, Unit("€")]
    public decimal Amount { get; set; }

    public ExpeditureState State { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Date} - {Partner}");
}

public enum ExpeditureState
{
    ApplicationSubmitted,
    TechnicalReview,
    BudgetaryReview,
    Approved
}

[AutoInit]
public static class ExpeditureOperation
{
    public static readonly ExecuteSymbol<ExpeditureEntity> Save;
    public static readonly DeleteSymbol<ExpeditureEntity> Delete;
}


[EntityKind(EntityKind.String, EntityData.Master)]
public class ContractualPartnerEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 300)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 300), EMailValidator]
    public string EMail { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ContractualPartnerOperation
{
    public static readonly ExecuteSymbol<ContractualPartnerEntity> Save;
    public static readonly DeleteSymbol<ContractualPartnerEntity> Delete;
}



[EntityKind(EntityKind.String, EntityData.Master)]
public class ExpeditureTypeEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }



    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ExpeditureTypeOperation
{
    public static readonly ExecuteSymbol<ExpeditureTypeEntity> Save;
    public static readonly DeleteSymbol<ExpeditureTypeEntity> Delete;
}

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
