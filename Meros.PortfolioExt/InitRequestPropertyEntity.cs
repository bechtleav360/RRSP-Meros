using Meros.Risk;
using System.Text.RegularExpressions;

namespace Meros.PortfolioExt;

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class InitiationRequestPropertyEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string ShortName { get; set; }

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
    public override string ToString() => As.Expression(() => ShortName);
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
    [StringLengthValidator(Max = 100), NotNullValidator(DisabledInModelBinder = true)]
    public string Key { get; set; }

    [StringLengthValidator(Max = 300)]
    public string DisplayName { get; set; }

    static Regex regex = new Regex("[^a-zA-Z0-9]");
    protected override void PreSaving(PreSavingContext ctx)
    {
        if (DisplayName.HasText() && Key.IsNullOrEmpty())
            Key = regex.Replace(DisplayName, "").ToLower().Trim().TryStart(100);

        base.PreSaving(ctx);
    }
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
