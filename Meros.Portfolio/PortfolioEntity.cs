using Meros.Project;
using Signum.Authorization;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PortfolioEntity : Entity, IProject
{    
    [StringLengthValidator(Max = 100), UniqueIndex]
    public string Name { get; set; }

    public PortfolioType Type { get; set; }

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
    public override string ToString() => As.Expression(() => $"{Type}: {Name}");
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

    public override string ToString() => Member.ToString()!;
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

public enum PortfolioType
{
    Portfolio,
    SuperPortfolio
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
    CommunicationAndReporting,
    SubPortfolios,
    PlanOverview,
    Progress
}

public class PortfolioLiteModel : ModelEntity
{
    public string Name { get; set; }
    public PortfolioType Type { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}
