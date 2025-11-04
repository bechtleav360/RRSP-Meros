using Meros.Risk;

namespace Meros.PortfolioExt;

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class InitiationRequestPropertyEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100), IdentifierValidator(IdentifierType.Ascii)]
    public string Key { get; set; }

    [StringLengthValidator(Max = 300)]
    public string DisplayName { get; set; }

    [StringLengthValidator(Max = 400)]
    public string? HelpText { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Placeholder { get; set; }

    public bool IsMandatory { get; set; }

    public InitiationRequestPropertyType Type { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<InitRequestPropertyOptionEmbedded> Options { get; set; } = new MList<InitRequestPropertyOptionEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Key);
}

public enum InitiationRequestPropertyType
{
    Text,
    Select,
    MultiSelect
}


[AutoInit]
public static class InitiationRequestPropertyOperation
{
    public static readonly ExecuteSymbol<InitiationRequestPropertyEntity> Save;
    public static readonly DeleteSymbol<InitiationRequestPropertyEntity> Delete;
}

public class InitRequestPropertyOptionEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100), IdentifierValidator(IdentifierType.Ascii)]
    public string Key { get; set; }

    [StringLengthValidator(Max = 300)]
    public string DisplayName { get; set; }
}


public class DomainInitMixin : MixinEntity
{
    DomainInitMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [PreserveOrder, NoRepeatValidator]
    public MList<InitiationRequestPropertyEntity> InitiationRequestProperties { get; set; } = new MList<InitiationRequestPropertyEntity>();
}
