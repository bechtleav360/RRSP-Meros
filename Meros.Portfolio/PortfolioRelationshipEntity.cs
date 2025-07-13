namespace Meros.Portfolio;


[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PortfolioRelationshipEntity : Entity
{
    [ImplementedBy(typeof(PortfolioEntity), typeof(ProjectInitiationRequestEntity))]
    public Lite<Entity> Source { get; set; }
    [ImplementedBy(typeof(PortfolioEntity), typeof(ProjectInitiationRequestEntity))]
    public Lite<Entity> Related { get; set; }
    
    public PortfolioRelationshipType Type { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Source} - {Related}");
}

[AutoInit]
public static class PortfolioRelationshipOperation
{
    public static readonly ExecuteSymbol<PortfolioRelationshipEntity> Save;
    public static readonly DeleteSymbol<PortfolioRelationshipEntity> Delete;
}

public enum PortfolioRelationshipType
{
    Dependency,
    Synergy,
    Risk,
    Chance
}
