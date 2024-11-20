using Meros.Planning.PSC;
using Meros.Planning.WorkPackage;
using Meros.Project;
using Meros.Protocol;
using Meros.Risk;
using Meros.Roadmap;
using Meros.Stakeholder;
using Signum.Files;
using Signum.Word;

namespace Meros.Planning.BusinessCase;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class BusinessCaseEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Project { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ProjectSummary { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectGoalEntity>> ProjectGoals { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? BusinessBackground { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? StrategicOrientation { get; set; }

    public DateOnly? BenefitStartDate { get; set; }

    public DateOnly? BenefitEndDate { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectGoalEntity>> ExpectedBenefits { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectGoalEntity>> NonFinancialBenefits { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectGoalEntity>> MeasurableCriteria { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? SourceOfFunding { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectRiskEntity>> Risks { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<MilestoneEntity>> Milestons { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? ProjectSponsors { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<StakeholderEntity>> Stakeholders { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? PossibleAlternatives { get; set; }

    [StringLengthValidator(MultiLine = true)]
    [Description("Cost-Benefit comparison")]
    public string? CostBenefitComparison { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<EventEntity>> ReviewDates { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? ReturnOnInvestment { get; set; }

    [StringLengthValidator(MultiLine = true)]
    [Description("Break-Even Analyse")]
    public string? BreakEvenAnalyse{ get; set; }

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
    [Description("Costs, Options and Investments")]
    CostsOptionsAndInvestment,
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
