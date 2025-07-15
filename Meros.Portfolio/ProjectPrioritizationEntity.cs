namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectPrioritizationEntity : Entity
{
    public Lite<PortfolioEntity> Portfolio { get; set; }
    
    public PrioritizationState State { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectInitiationRequestEntity>> Projects { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{typeof(ProjectPrioritizationEntity).NiceName()} - {Portfolio}");
}

[AutoInit]
public static class ProjectPrioritizationOperation
{    
    public static readonly ConstructSymbol<ProjectPrioritizationEntity>.From<PortfolioEntity> PrioritzeProjects;
    public static readonly ExecuteSymbol<ProjectPrioritizationEntity> Save;
    public static readonly ExecuteSymbol<ProjectPrioritizationEntity> Approve;
    public static readonly ExecuteSymbol<ProjectPrioritizationEntity> Decline;
    public static readonly DeleteSymbol<ProjectPrioritizationEntity> Delete;
}

public enum PrioritizationState
{
    Created,
    Approved,
    Declined
}
