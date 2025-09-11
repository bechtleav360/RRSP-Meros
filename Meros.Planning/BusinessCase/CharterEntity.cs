using Meros.Planning.Base;
using Meros.Planning.PSC;
using Meros.Planning.WorkPackage;
using Meros.Project;
using Meros.Protocol;
using Meros.Risk;
using Meros.Stakeholder;
using Signum.Files;
using Signum.Word;

namespace Meros.Planning.BusinessCase;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class CharterEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Domain { get; set; }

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
    public MList<Lite<RiskEntity>> Risks { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<MilestoneEntity>> Milestons { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? Resources { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<PlanningRoleEntity>> Roles { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<EventEntity>> ReviewDates { get; set; } = [];

    public CharterTextBlockEntity? Method { get; set; }
    public CharterTextBlockEntity? Summary { get; set; }
    public CharterTextBlockEntity? ChangeManagement { get; set; }
    public CharterTextBlockEntity? ConfigurationManagement { get; set; }
    public CharterTextBlockEntity? RoleDescription { get; set; }
    
    public string? BusinessImplementation { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<BusinessCaseBaselineEmbedded> Baselines { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Domain}");
}

[AutoInit]
public static class CharterOperation
{
    public static readonly ExecuteSymbol<CharterEntity> Save;
    public static readonly ExecuteSymbol<CharterEntity> CreateBaseline;
}

public enum ProjectCharterMessage
{
    Overview,
    Name,
    Scope,
    Costs,
    [Description("Costs, Time and Resources")]
    CostsTimeAndResources,
    Resources,
    ExpectedTotalCosts,
    RiskAssessment,
    ScheduleAndMilestones,
    TimeFrame,
    ChangeHistory,
    [Description("Select {0}")]
    Select0,
    Summary,
    CharterTemplateNotFound,
    BaselineTitle,
    PleaseTypeInTheTitleOfBaseline,
    NoBaselineCreated,
    ThisTextIsUsedInChartersIfYouChangeItWillBeChangedEveryWhere,
    CloneAndEdit,
    Procedure
}


[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectCharterTemplateEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Source { get; set; }

    public Lite<WordTemplateEntity> Template { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Source}");
}

[AutoInit]
public static class ProjectCharterTemplateOperation
{
    public static readonly ExecuteSymbol<ProjectCharterTemplateEntity> Save;
    public static readonly DeleteSymbol<ProjectCharterTemplateEntity> Delete;
}

[EntityKind(EntityKind.SharedPart, EntityData.Transactional)]
public class CharterTextBlockEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<CharterEntity>? Charter { get; set; }

    public PropertyRouteEntity Property { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Text { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProjectCharterTextBlockOperation
{
    public static readonly ExecuteSymbol<CharterTextBlockEntity> Save;
    public static readonly DeleteSymbol<CharterTextBlockEntity> Delete;
}
