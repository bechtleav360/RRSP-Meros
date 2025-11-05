using Meros.Project;
using Microsoft.SqlServer.Types;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Utilities.Reflection;

namespace Meros.Tasks;

[EntityKind(EntityKind.Main, EntityData.Transactional), PrimaryKey(typeof(Guid))]
public class TaskEntity : Entity, ITextWithImagesEntity
{
    public DateTime CreationDate { get; set; } = Clock.Now;

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [NotNullValidator(DisabledInModelBinder = true)]
    public Lite<UserEntity> CreatedBy { get; set; }

    [ImplementedBy(typeof(ProjectEntity), typeof(ProgramEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    [StringLengthValidator(Max = 10), HiddenProperty]
    public string ProjectPrefix { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0, DisabledInModelBinder = true)]
    public int TaskNumber { get; set; }

    [AutoExpressionField]
    public string TaskCode => As.Expression(() => ProjectPrefix + "-" + TaskNumber);

    [StringLengthValidator(Min = 1, Max = 1000)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    string? ITextWithImagesEntity.TextWithImages
    {
        get => Description;
        set => Description = value;
    }

    public ColumnEntity? Column { get; set; }

    public TaskState State { get; set; }

    public DateTime? ArchivedOn { get; set; }

    public decimal? Order { get; set; }

    public bool DisableOrderIndex { get; set; }

    [DateTimePrecisionValidator(DateTimePrecision.Minutes)]
    public DateTime? DueDate { get; set; }

    [AutoExpressionField]
    public DueDateState? DueDateState => As.Expression(() =>
    DueDate == null ? (DueDateState?)null :
    Column == null || Column.ArchiveTasksOlderThan != null ? (DueDateState?)null :
    (DueDate.Value - Clock.Now).TotalHours < 0 ? Tasks.DueDateState.Overdue :
    (DueDate.Value - Clock.Now).TotalHours < ((Entity)Domain.Entity).Mixin<DomainTaskMixin>().DueDateDanger ? Tasks.DueDateState.Danger :
    (DueDate.Value - Clock.Now).TotalHours < ((Entity)Domain.Entity).Mixin<DomainTaskMixin>().DueDateWarning ? Tasks.DueDateState.Warning :
    Tasks.DueDateState.OnTime);

    public TaskPriority? Priority { get; set; }

    public int? Effort { get; set; }

    [NoRepeatValidator]
    public MList<LabelEntity> Labels { get; set; } = new MList<LabelEntity>();

    public Lite<UserEntity>? AssignedTo { get; set; }

    [Ignore]
    public Lite<TaskEntity>? FromTask { get; set; }

    [Ignore]
    public TaskRelationshipType? FromTaskRelationship { get; set; }

    public bool AvoidConsecutiveWorkLimit { get; set; }

    public bool AlwaysOnTop { get; set; }
    
    public bool SelectWorkLogCommentFromList { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? CommentList { get; set; }

    public TaskBudgetEmbedded? Budget { get; set; }

    public bool OnlyAllowedUsers { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> AllowedUsers { get; set; } = [];

    public override void SetSelfModified()
    {
        base.SetSelfModified();
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{TaskCode} - {Title.Etc(100)}"); //If changed, check CreateBillableWorkLogFromWorkLog

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(Route) && !Validator.InModelBinder)
        {
            if (Route.IsNull || Route.GetLevel() == 0)
                return "Invalid Route";
        }

        if (pi.Name == nameof(Column))
        {
            if (Column != null && !Column.Domain.Is(Domain))
                return "Column belongs to another project";

            return (pi, Column).IsSetOnlyWhen(State == TaskState.Active);
        }

        if(pi.Name == nameof(Order) && !Validator.InModelBinder)
            return (pi, Order).IsSetOnlyWhen(State == TaskState.Active);

        if (pi.Name == nameof(Labels))
        {
            var errors = Labels.Where(l => !l.Domain.Is(Domain));
            if (errors.Any())
                return $"Labels {errors.CommaAnd()} belongs to another project";
        }

        if(pi.Name == nameof(ArchivedOn))
        {
            return (pi, ArchivedOn).IsSetOnlyWhen(State == TaskState.ArchivedDiscarded || State == TaskState.ArchivedDone);
        }

        if(pi.Name == nameof(AssignedTo))
        {
            if (AssignedTo == null && Column != null && Column.AssignedToMandatory && !Validator.InModelBinder)
                return ValidationMessage._0IsNecessaryOnState1.NiceToString(pi.NiceName(), Column);
        }

        if(pi.Name == nameof(CommentList))
        {
            if (SelectWorkLogCommentFromList && !CommentList.HasText())
                return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(pi.NiceName(), 
                    ReflectionTools.GetPropertyInfo((TaskEntity t) => t.SelectWorkLogCommentFromList).NiceName());
        }

        return base.PropertyValidation(pi);
    }
}

[InTypeScript(true), DescriptionOptions(DescriptionOptions.Members | DescriptionOptions.Description)]
public enum DueDateState
{
    OnTime,
    Warning,
    Danger,
    Overdue
}

public enum TaskState
{
    Active,
    [Description("Archived (done)")]
    ArchivedDone,
    [Description("Archived (discarded)")]
    ArchivedDiscarded,
}

[AutoInit]
public static class TaskOperation
{
    public static readonly ExecuteSymbol<TaskEntity> Save;

    [Description("Archive (discarded)")]
    public static readonly ExecuteSymbol<TaskEntity> ArchiveDiscard;
 
    [Description("Archive (done)")]
    public static readonly ExecuteSymbol<TaskEntity> ArchiveDone;
    public static readonly ExecuteSymbol<TaskEntity> Reactivate;
    public static readonly DeleteSymbol<TaskEntity> Delete;
    public static readonly DeleteSymbol<TaskEntity> DeleteWithAlternative;
    public static readonly ExecuteSymbol<TaskEntity> Move;
    public static readonly ConstructSymbol<TaskEntity>.From<ColumnEntity> CreateTaskFromColumn;
    public static readonly ConstructSymbol<TaskEntity>.From<TaskEntity> CreateTaskFromTask;
    public static readonly ExecuteSymbol<TaskEntity> ChangeAssignedTo;
    public static readonly ExecuteSymbol<TaskEntity> ChangePriority;
    public static readonly ExecuteSymbol<TaskEntity> MigrateToExistingProject;
}

public class TaskBudgetEmbedded : EmbeddedEntity
{
    [NotNullValidator(Disabled =true)]
    public Lite<UserEntity> Creator { get; set; }

    [Unit("Hrs")]
    public int Hours { get; set; }

    public bool LimitWorkLogsToBudget { get; set; }
}

[AutoInit]
public static class TaskAlert
{
    public static readonly AlertTypeSymbol NewTaskCreatedForYou;
    public static readonly AlertTypeSymbol NewTaskAssignedToYou;
    public static readonly AlertTypeSymbol NoLongerAssignedToTask;

    public static readonly AlertTypeSymbol YourTaskHasBeenModified;
    public static readonly AlertTypeSymbol YourTaskHasBeenDeleted;
    public static readonly AlertTypeSymbol YourTaskHasBeenDeletedWithAlternative;
    public static readonly AlertTypeSymbol YourTaskHasBeenMoved;
    public static readonly AlertTypeSymbol YourTaskHasBeenDiscarded;
    public static readonly AlertTypeSymbol YourTaskHasBeenReactivated;

    public static readonly AlertTypeSymbol NewTaskCreated;
    public static readonly AlertTypeSymbol TaskAssignedToChanged;

    public static readonly AlertTypeSymbol TaskHasBeenModified;
    public static readonly AlertTypeSymbol TaskHasBeenDeleted;
    public static readonly AlertTypeSymbol TaskHasBeenDeletedWithAlternative;
    public static readonly AlertTypeSymbol TaskHasBeenMoved;
    public static readonly AlertTypeSymbol TaskHasBeenDiscarded;
    public static readonly AlertTypeSymbol TaskHasBeenReactivated;

    public static readonly AlertTypeSymbol YourTaskPriorityChanged;
    public static readonly AlertTypeSymbol TaskPriorityChanged;
    
    public static readonly AlertTypeSymbol TaskBudgetWarning;
    public static readonly AlertTypeSymbol TaskBudgetExceedsLimit;
}

public enum TaskAlertMessage
{
    [Description("[Target] has been created for you")]
    TargetHasBeenCreatedForYou,

    [Description("You have been assigned to [Target]")]
    YouHaveBeenAssignedToTarget,

    [Description("You are no longer assigned to [Target]")]
    YouAreNoLongerAssignedToTarget,

    [Description("Your task [Target] has been modified")]
    YourTaskTargetHasBeenModified,

    [Description("Your task [Target:{0}] has been deleted")]
    YourTaskTarget0HasBeenDeleted,

    [Description("Your task [Target:{0}] has been deleted with {1} as alternative")]
    YourTaskTarget0HasBeenDeletedWith1AsAlternative,

    [Description("Your task [Target] has been moved to {0}")]
    YourTaskTargetHasBeenMovedTo0,

    [Description("Your task [Target] has been discarded")]
    YourTaskTargetHasBeenDiscarded,

    [Description("Your task [Target] has been reactivated")]
    YourTaskTargetHasBeenReactivated,

    [Description("[Target] has been created")]
    TargetHasBeenCreated,

    [Description("[Target] has been assigned to {0} (was {1})")]
    TargetHasBeenAssignedTo0Was1,

    [Description("[Target] has been modified")]
    TargetHasBeenModified,

    [Description("[Target:{0}] has been deleted")]
    Target0HasBeenDeleted,

    [Description("[Target:{0}] has been deleted with {1} as alternative")]
    Target0HasBeenDeletedWith1AsAlternative,

    [Description("[Target] has been moved to {0}")]
    TargetHasBeenMovedTo0,

    [Description("[Target] has been discarded")]
    TargetHasBeenDiscarded,

    [Description("[Target] has been reactivated")]
    TargetHasBeenReactivated,

    [Description("The priority of [Target] has changed from {0} to {1}")]
    ThePriorityOfTargetHasChangedFrom0To1,

    [Description("The priority of your task [Target] has changed from {0} to {1}")]
    ThePriorityOfYourTaskTargetHasChangedFrom0To1,

    [Description("Consumed {0} hours of {1} hours that assigned to [Target]")]
    Consumed0HoursOf1HoursThatAssignedToTarget,

    [Description("{0} can not create new Work Log for [Target], because exceeds task budget limit.")]
    _0CanNotCreateNewWorkLogForTargetBecauseExceedsTaskBudgetLimit,
}

public class TaskMoveOptionsModel : ModelEntity
{
    public Lite<ColumnEntity> Column { get; set; }
    public Lite<TaskEntity>? Next { get; set; }
    public Lite<TaskEntity>? Previous { get; set; }
    public bool SetAsLastTask { get; set; }
}

public class TaskMoveProjectOptionsModel : ModelEntity
{
    public Lite<ProjectEntity> Project { get; set; }
}

[EntityKind(EntityKind.System, EntityData.Transactional)]
public class TaskTransitionEntity : Entity
{
    public DateTime CreationDate { get; set; } = Clock.Now;

    public Lite<UserEntity> User { get; set; }

    public Lite<TaskEntity> Task { get; set; }

    [AvoidForeignKey]
    public Lite<ColumnEntity>? From { get; set; }

    public int? FromPosition { get; set; }

    [AvoidForeignKey]
    public Lite<ColumnEntity>? To { get; set; }

    public int? ToPosition { get; set; }

    public NotificationType NotificationType { get; set; }

}

[EntityKind(EntityKind.System, EntityData.Transactional)]
public class TaskAssignedLogEntity : Entity
{
    public DateTime StartDate { get; set; }
    public DateTime? EndDate { get; set; }

    [AutoExpressionField]
    public TimeSpan Duration => As.Expression(() => (EndDate ?? Clock.Now) - StartDate);

    public Lite<UserEntity> AssignedTo { get; set; }

    public Lite<TaskEntity> Task { get; set; }

}

public enum TaskMessage
{
    [Description("Create task…")]
    CreateTask,
    Create,
    Comment,
    DropHere,
    Uploading,
    Relationships,
    [Description("Column {0} archives tasks as done")]
    Column0ArchivesTasksAsDone,
    [Description("Column {0} archives tasks as discarded")]
    Column0ArchivesTasksAsDiscarded,
    ChildTasks,
    ParentTask,
    DescendantTasks,
    AncestorTasks,
    BilledTask,
    [Description("Include {0}")]
    Include0,
    [Description("Migrate")]
    Migrate,
    [Description("Are you sure you want to archive all the tasks in {0}?")]
    AreYouSureYouWantoToArchiveAllTheTasksIn0,
    OnlyApplicable,
    OnlyActive,
    [Description("To String")]
    ToStr,
    ProjectForNewTask,
    PleaseSelectTheProjectForTheNewTask,
    [Description("Only from {0}")]
    OnlyFrom0,
    [Description("The worklogs belong to different tasks: {0}")]
    TheWorkLogsBelongToDifferentTasks0,
    [Description("Project {0} has not labels with type Billable")]
    Project0HasNoLabelsWithTypeBillable,
    [Description("Select new billable label")]
    SelectNewBillableLabel,
    [Description("Please select the new label for task {0} to:")]
    PleaseSelectALabelForTask0,
    [Description("Change the label in the local Task")]
    ChangeTheLabelInTheLocalTask,
    [Description("Change the label in Azure DevOps WorkItem")]
    ChangeTheLabelInAzureDevOpsWotkItem,
    [Description("Recalculate Billable for all selected work logs")]
    RecalculateBillableForAllSelectedWorkLogs,

    InheritedLabelsWithType,
    AncestorsBillableLabels,

    Change,
    [Description("This rule will apply to new WorkLogs")]
    ThisRuleWillApplyToNewWorkLogs,
    [Description("This rule will apply to new WorkLogs from {0} ({1})")]
    ThisRuleWillApplyToNewWorkLogsFrom01,
    InheritedLabelsWithoutType,
    
    AssignedWorkLogsDuraitonIsMoreThanBudget,
    [Description("Consumed {0} hours of {1} hours task budget ({2} hours remaining)")]    
    Consumed0Of1TaskBudget2Rmaining,        

    MoveTo,

    Label, 
    InheritedLabel,
    TasksModuleIsOnlyEditableInProjectDomain,

    [Description("Synchronizing {0} With TFS")]
    Synchronizing0WithTFS,

    LabelInUse,

    [Description("This label is used in {0} task(s)")]
    ThisLabelIsUsedIn0Tasks,
    [Description("Do you still want to remove the label?")]
    DoYouStillWantToRemoveTheLabel
}

public enum NotificationType
{
    Created,
    Modified,
    Moved,
    Commented,
    Attached,
    Done,
    Discarded,
    Unarchived,
}


[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class TaskRelationshipEntity : Entity
{
    public Lite<TaskEntity> FromTask { get; set; }
    public Lite<TaskEntity> ToTask { get; set; }
    public TaskRelationshipType Type { get; set; }
}

[AutoInit]
public static class TaskRelationshipOperation
{
    public static readonly ExecuteSymbol<TaskRelationshipEntity> Save;
    public static readonly ExecuteSymbol<TaskRelationshipEntity> Delete;
}

public enum TaskRelationshipType
{
    Parent, 
    Child,
    Next,
    Previous,
}


public enum TaskPriority
{
    Lowest = -2,
    Low = -1,
    Medium = 0,
    High = 1, 
    Highest = 2,
}

public class TaskConfigEmbedded : EmbeddedEntity
{
    public int MinTaskNumber { get; set; } = 100000;

    [StringLengthValidator(Max = 100)]
    public string? TFSGitUrl { get; set; }

    [StringLengthValidator(Max = 100), Format("password")]
    public string? TFSAccessToken { get; set; }

    [Unit("hrs")]
    public double CacheReposAndTeams { get; set; }

}

public class DomainRoleTaskMixin : MixinEntity
{
    DomainRoleTaskMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public AccessLevel Tasks { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        var dr = (DomainRoleEntity)MainEntity;

        if (pi.Name == nameof(Tasks) && Tasks != AccessLevel.None)
            return dr.CompatibleWith(pi, (TaskEntity r) => r.Domain);

        return base.PropertyValidation(pi);
    }
}
