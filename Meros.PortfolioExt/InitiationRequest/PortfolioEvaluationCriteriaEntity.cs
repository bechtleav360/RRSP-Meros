namespace Meros.PortfolioExt.InitiationRequest;


[EntityKind(EntityKind.SharedPart, EntityData.Master)]
public class PortfolioEvaluationDimensionEntity : Entity, ICanBeOrdered
{
    public Lite<InitiationRequestGlobalConfigurationEntity>? GlobalConfiguration { get; set; }

    [UniqueIndex]
    [StringLengthValidator(Max = 100), Translatable]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine = true), Translatable]
    public string? Description { get; set; }

    public decimal Weight { get; set; }

    public int Order { get; set; }

    [Ignore, QueryableProperty]
    [PreserveOrder, NoRepeatValidator]
    public MList<PortfolioEvaluationCriteriaEntity> EvaluationCriterias { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Order + 1}. {Name}");
}

[EntityKind(EntityKind.SharedPart, EntityData.Master)]
public class PortfolioEvaluationCriteriaEntity : Entity, ICanBeOrdered
{
    public Lite<PortfolioEvaluationDimensionEntity>? Dimension { get; set; }

    [StringLengthValidator(Max = 100), Translatable]
    public string? SubCategory { get; set; }

    [StringLengthValidator(Max = 100), Translatable]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine = true), Translatable]
    public string? Description { get; set; }

    public int Order { get; set; }

    public decimal Weight { get; set; }

    public bool Reverse { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}
