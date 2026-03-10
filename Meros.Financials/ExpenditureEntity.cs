using Meros.Project;

namespace Meros.Financials;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ExpenditureEntity : Entity
{
    public Lite<RevenueEntity> Revenue { get; set; }

    [StringLengthValidator(Max = 300), XmlStringValidator]
    public string Title { get; set; }

    public DateOnly Date { get; set; }

    public Lite<ContractualPartnerEntity>? Partner { get; set; }

    public Lite<ExpenditureTypeEntity> Type { get; set; }

    [DecimalsValidator, Unit("€")]
    public decimal Amount { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Date} - {Partner}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Date) && Date.Year != ((RevenueLiteModel)Revenue.Model!).FinancialYear)
            return FinancialMessage.YearShouldBe0.NiceToString(((RevenueLiteModel)Revenue.Model!).FinancialYear);

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class ExpenditureOperation
{
    public static readonly ExecuteSymbol<ExpenditureEntity> Save;
    public static readonly DeleteSymbol<ExpenditureEntity> Delete;
}

[EntityKind(EntityKind.String, EntityData.Master)]
public class ContractualPartnerEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 300), XmlStringValidator]
    public string Name { get; set; }

    [StringLengthValidator(Max = 300), EMailValidator, XmlStringValidator]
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
public class ExpenditureTypeEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ExpenditureTypeOperation
{
    public static readonly ExecuteSymbol<ExpenditureTypeEntity> Save;
    public static readonly DeleteSymbol<ExpenditureTypeEntity> Delete;
}
