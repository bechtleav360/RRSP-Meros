using Meros.Project;

namespace Meros.Financials;

[EntityKind(EntityKind.String, EntityData.Master)]
public class ExpenditureEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    public DateOnly Date { get; set; }

    public Lite<ContractualPartnerEntity> Partner { get; set; }

    public Lite<ExpenditureTypeEntity> Type { get; set; }

    [DecimalsValidator, Unit("€")]
    public decimal Amount { get; set; }

    public ExpenditureState State { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Date} - {Partner}");
}

public enum ExpenditureState
{
    ApplicationSubmitted,
    TechnicalReview,
    BudgetaryReview,
    Approved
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
public class ExpenditureTypeEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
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
