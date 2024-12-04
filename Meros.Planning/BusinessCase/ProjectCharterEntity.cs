using Meros.Planning.Base;
using Meros.Planning.PSC;
using Meros.Project;
using Meros.Protocol;
using Meros.Risk;
using Meros.Roadmap;
using Meros.Stakeholder;
using Signum.Files;
using Signum.Word;

namespace Meros.Planning.BusinessCase;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectCharterEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Project { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ProjectSummary { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ScopeSummary { get; set; }
    
    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectRequirementEntity>> InScopeRequirements { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectRequirementEntity>> OutOfScopeRequirements { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? SuccessCriteria { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectGoalEntity>> SuccessCriteriaGoals { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? Stakeholders { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectGoalEntity>> StakeholderGoals { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectDeliverableEntity>> Deliverables { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? Requirement { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectRequirementEntity>> Requirements { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? Constraint { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectConstraintEntity>> Constraints { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? Assumption { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectAssumptionEntity>> Assumptions { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? Risk { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectRiskEntity>> Risks { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<MilestoneEntity>> Milestons { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? Resources { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<PlanningRoleEntity>> Roles { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<EventEntity>> ReviewDates { get; set; } = [];

    public ProjectCharterTextBlockEntity? Method { get; set; }
    public ProjectCharterTextBlockEntity? Summary { get; set; }
    public ProjectCharterTextBlockEntity? ChangeManagement { get; set; }
    public ProjectCharterTextBlockEntity? ConfigurationManagement { get; set; }
    public ProjectCharterTextBlockEntity? BusinessImplementation { get; set; }
    public ProjectCharterTextBlockEntity? RoleDescription { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<BusinessCaseBaselineEmbedded> Baselines { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Project}");
}

[AutoInit]
public static class ProjectCharterOperation
{
    public static readonly ExecuteSymbol<ProjectCharterEntity> Save;
    public static readonly ExecuteSymbol<ProjectCharterEntity> CreateBaseline;
}

public enum ProjectCharterMessage
{
    ProjectOverview,
    ProjectName,
    ProjectScope,
    ReasonsForTheProject,
    BenefitsAndResults,
    Costs,
    [Description("Costs, Time and Resources")]
    CostsTimeAndResources,
    Resources,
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
    ProjectCharterTemplateNotFound,
    BaselineTitle,
    PleaseTypeInTheTitleOfBaseline,
    NoBaselineCreated,
    ThisTextTemplateIsUsed
}


[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectProjectCharterTemplateEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Project { get; set; }

    public Lite<WordTemplateEntity> Template { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Project}");
}

[AutoInit]
public static class ProjectProjectCharterTemplateOperation
{
    public static readonly ExecuteSymbol<ProjectProjectCharterTemplateEntity> Save;
    public static readonly DeleteSymbol<ProjectProjectCharterTemplateEntity> Delete;
}


[EntityKind(EntityKind.SharedPart, EntityData.Transactional)]
public class ProjectCharterTextBlockEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<ProjectCharterEntity>? Owner { get; set; }

    public PropertyRouteEntity Property { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Text { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProjectCharterTextBlockOperation
{
    public static readonly ExecuteSymbol<ProjectCharterTextBlockEntity> Save;
    public static readonly DeleteSymbol<ProjectCharterTextBlockEntity> Delete;
}
