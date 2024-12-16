using Meros.Planning.PSC;
using Meros.Project;
using Meros.Protocol;
using Meros.Risk;
using Signum.Files;
using Signum.Word;

namespace Meros.Planning.BusinessCase;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class BusinessCaseEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Project { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ClientSummary { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Reasons { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectGoalEntity>> ReasonGoals { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? Options { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ExpectedBenefits { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectGoalEntity>> ExpectedBenefitsGoals { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? TimeFrame { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<MilestoneEntity>> Milestons { get; set; } = [];
    
    [StringLengthValidator(MultiLine = true)]
    public string? ExpectedNegativeSideEffect { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? InvestmentCalculation { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? MainRisks { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectRiskEntity>> Risks { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<BusinessCaseBaselineEmbedded> Baselines { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Project}");
}

[AutoInit]
public static class BusinessCaseOperation
{
    public static readonly ExecuteSymbol<BusinessCaseEntity> Save;
    public static readonly ExecuteSymbol<BusinessCaseEntity> CreateBaseline;
}

public enum BusinessCaseMessage
{
    ProjectOverview,
    ProjectName,
    ReasonsForTheProject,
    BenefitsAndResults,
    Costs,
    [Description("Options and Investments")]
    OptionsAndInvestment,
    ExpectedTotalCosts,
    RiskAssessment,
    ScheduleAndMilestones,
    Schedules,
    StakeholdersAndGovernance,
    ProjectTimeFrame,
    CommitteesAndSteeringCommittee,
    OptionsAndAlternatives,
    InvestmentAssessment,
    ChangeHistory,
    ShowAdvancedFields,
    HideAdvancedFields,
    [Description("Select {0}")]
    Select0,
    Summary,
    BusinessCaseTemplateNotFound,
    BaselineTitle,
    PleaseTypeInTheTitleOfBaseline,
    NoBaselineCreated
}

public class BusinessCaseBaselineEmbedded : EmbeddedEntity
{
    [DefaultFileType(nameof(BusinessCaseFileType.BaseLine), nameof(BusinessCaseFileType))]
    public FilePathEmbedded BaseLine { get; set; }

    public int Version { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Title { get; set; }
}

[AutoInit]
public static class BusinessCaseFileType
{
    public static readonly FileTypeSymbol BaseLine;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectBusinessCaseTemplateEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Project { get; set; }

    public Lite<WordTemplateEntity> Template { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Project}");
}

[AutoInit]
public static class ProjectBusinessCaseTemplateOperation
{
    public static readonly ExecuteSymbol<ProjectBusinessCaseTemplateEntity> Save;
    public static readonly DeleteSymbol<ProjectBusinessCaseTemplateEntity> Delete;
}
