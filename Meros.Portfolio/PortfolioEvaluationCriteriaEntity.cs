namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PortfolioEvaluationCriteriaEntity : Entity
{
    public PortfolioEvaluationDimension Dimension { get; set; }

    [StringLengthValidator(Max = 100), Translatable]
    public string Name { get; set; }

    public decimal Weight { get; set; }

    public bool Reverse { get; set; }

    public decimal Order { get; set; }

    public bool Disabled { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);    
}

[AutoInit]
public static class PortfolioEvaluationCriteriaOperation
{
    public static readonly ExecuteSymbol<PortfolioEvaluationCriteriaEntity> Save;
    public static readonly DeleteSymbol<PortfolioEvaluationCriteriaEntity> Delete;
}

public enum PortfolioEvaluationDimension
{
    Dimension1_StrategicImportance,
    Dimension2_Urgency,
    Dimension3_ResourcesAndFeasibility,
    Dimension4_RiskAssessment,
    Dimension5_PortfolioIntegration,
}
