using Meros.Project;
using Meros.Project.Portfolio;
using Meros.Project.Program;

namespace Meros.PortfolioExt.PortfolioRelationship;


[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PortfolioRelationshipEntity : Entity
{
    [ImplementedBy(typeof(PortfolioEntity), typeof(ProgramEntity), typeof(ProjectEntity))]
    public Lite<IDomainEntity> Source { get; set; }

    [ImplementedBy(typeof(PortfolioEntity), typeof(ProgramEntity), typeof(ProjectEntity))]
    public Lite<IDomainEntity> Target { get; set; }
    
    public PortfolioRelationshipType Type { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Source} - {Target}");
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
