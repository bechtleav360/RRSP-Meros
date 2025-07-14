using Meros.Project;
using Signum.Authorization;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PortfolioEntity : Entity, IProjectRisk
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<PortfolioEntity>? ParentPortfolio { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Purpose { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? StrategicAlignment { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? IncludedInScope { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ExcludedFromScope { get; set; }

    [NumberBetweenValidator(2000, 2100)]
    public int? StartYear { get; set; }

    [NumberBetweenValidator(2000, 2100)]
    public int? EndYear { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<PortfolioSteeringCommitteeMemberEmbedded> SteeringCommittee { get; set; } = [];

    public ManagementOfficeEmbedded? ManagementOffice { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? CriticalDependencies { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<DescriptiveItemEmbedded> Reporting { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<DescriptiveItemEmbedded> CommunicationChannels { get; set; } = [];

    public Lite<UserEntity>? Responsible { get; set; }

    [Unit("€")]
    public decimal AverageDailyRate { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PortfolioOperation
{
    public static readonly ExecuteSymbol<PortfolioEntity> Save;
    public static readonly DeleteSymbol<PortfolioEntity> Delete;
}

public class PortfolioSteeringCommitteeMemberEmbedded : EmbeddedEntity
{
    public Lite<UserEntity> Member { get; set; }

    public bool IsManager { get; set; }
    public bool IsChair { get; set; }
}

public class ManagementOfficeEmbedded : EmbeddedEntity
{
    public Lite<UserEntity>? Lead { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> Team { get; set; } = [];
}

public class DescriptiveItemEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectCategoryEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProjectCategoryOperation
{
    public static readonly ExecuteSymbol<ProjectCategoryEntity> Save;
    public static readonly DeleteSymbol<ProjectCategoryEntity> Delete;
}

public class PortfolioProjectEmbedded : EmbeddedEntity
{
    [ImplementedBy(typeof(ProjectEntity), typeof(ProjectInitiationRequestEntity))]
    public Lite<Entity> Project { get; set; }

    public ProjectPriority Priority { get; set; }

    public Lite<ProjectCategoryEntity> Category { get; set; }

    [NumberBetweenValidator(1, 100)]
    public decimal Value { get; set; }

    [NumberBetweenValidator(1, 100)]
    public decimal Complexity { get; set; }
}

public enum ProjectPriority
{
    Low,
    Medium,
    High    
}

public enum PortfolioQuery
{
    PortfolioProjectStatusReports,
}

public enum PortfolioMessage
{
    Overview,
    Scope,
    ObjectivesAndSuccessCriteria,
    Components,
    GovernanceStructure,
    ResourcesAndBudget,
    RisksAndDependencies,
    CommunicationAndReporting
}
