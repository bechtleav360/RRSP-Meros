using Meros.Project;
using Meros.Tasks;
using Signum.Authorization;

namespace Meros.Planning.Sprint;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class SprintEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    public int Number { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    [Ignore, QueryableProperty, BindParent]
    [PreserveOrder, NoRepeatValidator]
    public MList<SprintWeekEntity> LockedWeeks { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Number}, {StartDate.ToShortDateString()} - {EndDate.ToShortDateString()}, {Project}");
}

[AutoInit]
public static class SprintOperation
{
    public static readonly ConstructSymbol<SprintEntity>.From<ProjectEntity> CreateSprintFromProject;
    public static readonly ExecuteSymbol<SprintEntity> Save;
    public static readonly DeleteSymbol<SprintEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class SprintWeekEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]
    public Lite<SprintEntity> Sprint { get; set; }

    public int Order { get; set; }
    
    public int WeekNumber { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Sprint} {WeekNumber}");
}

[AutoInit]
public static class SprintWeekOperation
{
    public static readonly ExecuteSymbol<SprintWeekEntity> Save;
    public static readonly DeleteSymbol<SprintWeekEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class SprintDayEntity : Entity
{
    public Lite<SprintEntity> Sprint { get; set; }

    public Lite<UserEntity> User { get; set; }

    public DateOnly Date { get; set; }

    public MoodLevel Mood { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<TaskEntity>> Tasks { get; set; } = [];


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} {Date.ToShortDateString()}");
}

[AutoInit]
public static class SprintDayOperation
{
    public static readonly ExecuteSymbol<SprintDayEntity> Save;
    public static readonly DeleteSymbol<SprintDayEntity> Delete;
}

public class SprintConfigurationEmbedded : EmbeddedEntity
{
    [Unit("W")]
    public int Duration { get; set; }

    public DateOnly StartDate { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(StartDate) && !StartDate.WeekStart().Equals(StartDate))
            return SprintMessage.OnlyTheFirstDayOfTheWeekCanBeSelected.NiceToString();

        return base.PropertyValidation(pi);
    }
}


public class ProjectSprintMixin : MixinEntity
{
    ProjectSprintMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }
    public SprintConfigurationEmbedded? SprintSetting { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ImportantLinks { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ProjectValues { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ProjectRules { get; set; }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectTopicEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Project { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? TopicStorage { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Fines { get; set; }
}

[AutoInit]
public static class ProjectTopicOperation
{
    public static readonly ExecuteSymbol<ProjectTopicEntity> Save;
    public static readonly DeleteSymbol<ProjectTopicEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectTeamEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectMemberEntity>> Members { get; set; } = [];


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProjectTeamOperation
{
    public static readonly ExecuteSymbol<ProjectTeamEntity> Save;
    public static readonly DeleteSymbol<ProjectTeamEntity> Delete;
}

public class SprintFilterModel : ModelEntity
{
    public Lite<SprintEntity>? Sprint { get; set; }
    public Lite<ProjectMemberEntity>? Member { get; set; }
    public Lite<ProjectTeamEntity>? Team { get; set; }
    public Lite<ProjectRoleEntity>? Role { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Task { get; set; }
}

public enum MoodLevel
{
    Great,
    Good,
    SoSo,
    Bad,
    Worst
}

public enum SprintMessage
{
    [Description("Week {0}")]
    Week0,
    Person, 
    WeeklyTarget,
    [Description("Select task ...")]
    SelectTask,
    CreateNewTask,
    SelectParentTask,
    SprintHUB,
    ProjectSprintConfigurationIsEmpty,
    OnlyTheFirstDayOfTheWeekCanBeSelected,
    [Description("What results did you achieve/complete yesterday?")]
    WhatResultsDidYouAchieveCompleteYesterday,
    [Description("What results are you achieving today?")]
    WhatResultsAreYouAchievingToday,
    [Description("What problems are you currently affected by or do you see in the future?")]
    WhatProblemsAreYouCurrentlyAffectedByOrDoYouSeeInTheFuture,
    [Description("How is your motivation today?")]
    HowIsYourMotivationToday,
    [Description("Action Tracker")]
    ActionTracker
}
