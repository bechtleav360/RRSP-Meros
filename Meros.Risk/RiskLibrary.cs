namespace Meros.Risk;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RiskLibraryEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string Title { get; set; }

    public PESTELCategoryType PESTELCategory { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? RiskDescription { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? CauseDescription { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? ImpactDescription { get; set; }

    [Description("Impact on Time")]
    public bool ImpactOnTime { get; set; }

    [Description("Impact on Budget")]
    public bool ImpactOnBudget { get; set; }

    [Description("Impact on Quality")]
    public bool ImpactOnQuality { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? PreventiveMeasureDescription { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? CorrectiveMeasureDescription { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Title);
}

[AutoInit]
public static class RiskLibraryOperation
{
    public static readonly ConstructSymbol<RiskLibraryEntity>.From<RiskEntity> CreateRiskLibraryFromRisk;
    public static readonly ExecuteSymbol<RiskLibraryEntity> Save;
    public static readonly DeleteSymbol<RiskLibraryEntity> Delete;
}
