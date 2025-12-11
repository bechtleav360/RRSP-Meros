using DocumentFormat.OpenXml.Wordprocessing;
using Meros.PlanningProject.Base;
using Meros.PlanningProject.PSC;
using Meros.Project;
using Meros.Protocol;
using Meros.Risk;
using Meros.Tasks;
using Microsoft.SqlServer.Types;
using Signum.Files;
using Signum.Utilities.Reflection;
using Signum.Word;
using static System.Runtime.InteropServices.JavaScript.JSType;

namespace Meros.PlanningProject.WorkPackage;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectPlanEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public DateOnly StartDate { get; set; } = Clock.Today;

    public DateOnly EndDate { get; set; } = Clock.Today.AddMonths(3);

    public int WorkingDaysPerWeek { get; set; } = 5;
    public int WeeksPerSprint { get; set; } = 3;

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal PlanTolerance { get; set; } = 0.2M;

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal RiskDrivenEffortWeight { get; set; } = 0.5M;

    [StringLengthValidator(Max = 7)]
    public string? BaselineColor { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<EventEntity>> Events { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProjectPlanOperation
{
    public static readonly ConstructSymbol<ProjectPlanEntity>.Simple Create;
    public static readonly ExecuteSymbol<ProjectPlanEntity> Save;
    public static readonly DeleteSymbol<ProjectPlanEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlanBaselineEntity : Entity
{
    public Lite<ProjectPlanEntity> ProjectPlan { get; set; }

    public DateTime Date { get; set; }
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public int Version { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name}" );
}

[AutoInit]
public static class PlanBaselineOperation
{
    public static readonly ConstructSymbol<PlanBaselineEntity>.From<ProjectPlanEntity> Create;
    public static readonly ExecuteSymbol<PlanBaselineEntity> Save;
    public static readonly DeleteSymbol<PlanBaselineEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectWorkPackageEntity : Entity
{   
    public Lite<ProjectPlanEntity> ProjectPlan { get; set; }

    public Lite<ProjectWorkPackageEntity>? Parent { get; set; }

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [StringLengthValidator()]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Purpose { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RequirementEntity> Requirements { get; set; } = [];

    [Unit("PD")]
    public decimal? MinimumEffort { get; set; }

    [Unit("PD")]
    public decimal? RiskDrivenEffort { get; set; }

    [Unit("PD")]
    public decimal? PlannedEffort { get; internal set; }

    public Lite<PlanningRoleEntity>? AssignedTo { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<DeliverableEntity> Deliverables { get; set; } = [];

    public WorkPackageType? Type { get; set; }

    public int? SprintNumber { get; set; }
    
    public int? WeekNumber { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectWorkPackageEntity>> Prerequisites { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<RiskEntity>> Risks { get; set; } = [];

    public DateTime? StartDate { get; set; }
    
    public int WaitingDuration { get; set; }

    public DateTime? EndDate { get; set; }

    public decimal EffectiveDuration { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal Progress { get; set; }

    public WorkPackageStatus Status { get; internal set; }

    [PreserveOrder, NoRepeatValidator]
    [DefaultFileType(nameof(WorkPackageFileType.Attachment), nameof(WorkPackageFileType))]
    public MList<FilePathEmbedded> Attachments { get; set; } = [];

    [DefaultFileType(nameof(WorkPackageFileType.ReportFile), nameof(WorkPackageFileType))]
    public FilePathEmbedded? GeneratedFile { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? IssueKey { get; set; }

    [StringLengthValidator(Max = 10)]
    public string? Color { get; set; }

    public Lite<MilestoneEntity>? Milestone { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"WP.{RouteId}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(Prerequisites) && Prerequisites.Count > 0)
        {
            if (WorkPackageLogic.DetectCycle(this, new HashSet<Lite<ProjectWorkPackageEntity>>()))
                return WorkPackageMessage.CycleDetectedInPredecessors.NiceToString();
        }

        return base.PropertyValidation(pi);
    }

    protected override void PreSaving(PreSavingContext ctx)
    {
        Status = Progress == 0 ? WorkPackageStatus.Open : Progress < 1 ? WorkPackageStatus.InProgress : WorkPackageStatus.Done;

        base.PreSaving(ctx);
    }
}

[AutoInit]
public static class ProjectWorkPackageOperation
{
    public static readonly ConstructSymbol<ProjectWorkPackageEntity>.FromMany<MilestoneEntity> CreateMilestones;
    public static readonly ExecuteSymbol<ProjectWorkPackageEntity> Save;
    public static readonly ExecuteSymbol<ProjectWorkPackageEntity> CreateSibling;
    public static readonly ExecuteSymbol<ProjectWorkPackageEntity> Move;
    public static readonly ExecuteSymbol<ProjectWorkPackageEntity> Generate;
    public static readonly ExecuteSymbol<ProjectWorkPackageEntity> UpdateDependentWorkPackages;
    public static readonly ExecuteSymbol<ProjectPlanEntity> UpdateManualByEffort;
    public static readonly ExecuteSymbol<ProjectEntity> SyncWorkPackages;
    public static readonly DeleteSymbol<ProjectWorkPackageEntity> Delete;
}



public enum WorkPackageType
{
    Epic,
    Feature,
    UserStory,
    Task
}

public enum WorkPackageStatus
{
    Open,
    InProgress,
    Done
}

public enum WorkPackageMessage
{
    WorkPackages,
    [Description("Sprint {0} from {1} to {2}")]
    Sprint0From1To2,
    WorkPackageDiagramm,
    CycleDetectedInPredecessors,
    Expand,
    Collapse,
    SecondRenderMode,
    [Description("For {0} role is not assigned")]
    For0RoleIsNotAssigned,
    [Description("For {0} in week {1} there is not enough resource to allocate")]
    For0InWeek1ThereIsNotEnoughResourceToAllocate,
    [Description("For {0} planned effort is not set")]
    For0PlannedEffortIsNotSet,
    SavePlanning,
    Summary,
    [Description("To get summary, start date, end date and planned effort of all nodes should be set.")]
    ToGetSummaryStartDateEndDateAndPlannedEffortOfAllNodesShouldBeSet,
    [Description("Duration (weeks)")]
    Duration,
    RequiredCapacity,
    [Description("Assigned capacity (PD)")]
    AssignedCapacityPD,
    [Description("Allocated capacity (PD)")]
    AllocatedCapacityPD,
    NumberOfIterations,
    NumberOfWorkPackages,
    RoleName,
    NotAssignedToAnyRole,
    [Description("End date with buffer ({0})")]
    EndDateWithBuffer0,
    Percent,
    NumberOfServices,
    ProjectSummary,
    WorkPackageTemplateNotFound,
    Generate,
    [Description("Project {0} was not found in JIRA projects")]
    Project0WasNotFoundInJiraProjects,
    PushToJira,
    [Description("In {0} Heirarchy level can not be more than {1} levels. \n {2} ")]
    In0HeirarchyLevelCanNotBeMoreThan1Levels2,
    [Description("Type can not set to Epic. \n {0} ")]
    TypeCanNotSetToEpic0,
    [Description("Type must set to Epic. \n {0} ")]
    TypeMustSetToEpic0,
    [Description("Type must set to Task. \n {0} ")]
    TypeMustSetToTask0,
    [Description("These work packages are updated both in Agile360 and {0}, please select the Sync source:")]
    TheseWorkPackagesAreUpdatedBothInAgile360And0PleaseSelectTheSyncSource,
    WorkPackagesAreChangedAfterSyncStart,
    JiraIssuesAreChangedAfterSyncStart,
    SelectSyncSource,
    AllConfigurationAreEmptyAtLeastOneOfThemShouldBeSet,
    JiraSettingInSyncConfigIsEmpty,
    TFSSettingInSyncConfigurationIsEmpty,
    [Description("JIRA Project Settings Error: Custom Field {0} in Issue type {1} not found.")]
    JiraProjectSettingsErrorCustomField0InIssueType1NotFound,
    [Description("There is not any mapping for {0}")]
    ThereIsNotAnyMappingFor0,
    [Description("Work package type is not defined. \n {0} ")]
    WorkPackageTypeIsNotDefined0,
    [Description("Child work package type is not valid according to the Parent type. \n {0} ")]
    ChildWorkPackageTypeIsNotValidAccordingToTheParentType,
    TFSWorkItemsAreChangedAfterSyncStart,
    [Description("TFS Project Settings Error: Custom Field {0} in Work Item type {1} not found.")]
    TFSProjectSettingsErrorCustomField0InWorkItemType1NotFound,
    [Description("Work package types {0}, are not mapped in {1}. \n {2}")]
    WorkPackageTypes0AreNotMappedIn1Settings2,
    Name,
    Info,
    Days,
    [Description("Work Package (WP) Name with Hierarchy (Project / Phase / Work Package (WP) / Milestone (MS) / User Story (US) / Task)")]
    WorkPackageWPNameWithHierarchyProjectPhaseWorkPackageWPMilestoneMSUserStoryUSTask,
    [Description("Work Package Basic info (Start-Date, End-Date, Work Duration, Prerequisites, Progress)")]
    WorkPackageBasicInfoStartDateEndDateWorkDurationPrerequisitesProgress,
    [Description("Work Package Effort info (Assigned role, Minimum Effor, Risk based Effort and Planned Effort)")]
    WorkPackageEffortInfoAssignedToMinimumEffortRiskDrivenEffortAndPlannedEffort,
    DateIsInvalid,
    Planner,
    OpenDetailView,
    [Description("Error: Start date is not set, calculated value is {0}")]
    ErrorStartDateIsNotSetCalculatedValueIs0,
    [Description("Error: End date is not set, calculated value is {0}")]
    ErrorEndDateIsNotSetCalculatedValueIs0,
    [Description("Warning: Start date is smaller than {0}")]
    WarningStartDateIsSmallerThan0,
    [Description("Warning: Start date is bigger than {0}")]
    WarningStartDateIsBiggerThan0,
    [Description("Warning: End date is bigger than {0}")]
    WarningEndDateIsBiggerThan0,
    [Description("Error: End date can not be smaller than {0}")]
    ErrorEndDateCanNotBeSmallerThan0,
    [Description("Error: Start date is smaller than plan start date {0}")]
    ErrorStartDateIsSmallerThanPlanStartDate0,
    [Description("Error: End date is bigger than plan end date {0}")]
    ErrorEndDateIsBiggerThanPlanEndDate0,
    [Description("Please confirm you want to delete work package {0} with all children!")]
    PleaseConfirmYouWantToDeleteWorkPackage0WithAllChildren,
    [Description("The work package {0} is used as prerequisite, please confirm you want to delete it with all its children and remove from prerequisites list!")]
    TheWorkPackage0IsUsedAsPrerequisitePleaseConfirmYouWantToDeleteItWithAllItsChildrenAndRemoveFromPrerequisitesList,
    [Description("Do you want dependent work packages to be moved by the same amount?")]
    DoYouWantDependentWorkPackagesToBeMovedByTheSameAmount,
    UpdateManualByEffort,
    AreYouSureYouWantToOverrideManualDatesByCalculatedDatesInEffortView,
    WorkPackageSyncConfigurationNotFound,
    NewBaseline,
    [Description("Row {0}, '{1}' is not set.")]
    Row01IsNotSet,
    [Description("Row {0}, Parent work package of Id {1} not found.")]
    Row0ParentWorkPackageOfId1NotFound,
    [Description("Row {0}, Previous node of Id {1} not found.")]
    Row0PreviousNodeOf1NotFound,
    [Description("Row {0}, Prerequisite node with Id {1} not found.")]
    Row0PrerequisiteNodeWithId1NotFound,
    UpdateCalculation,
    [Description("These nodes will be affected: \n{0} \nDo you want to update their dates automatically?")]    
    TheseNodesWillBeAffected0DoYouWantToUpdateTheirDatesAutomatically,
    PlanOverview,
    Options,
    TotalItems,
    TotalItemsNeedingAttention,
    ItemsOnTrack, 
    ProgressFromPlanner,
}

public class SavePlanModel : ModelEntity
{
    public Lite<ProjectWorkPackageEntity> WorkPackage { get; set; }

    public DateTime StartDate { get; set; }

    public DateTime EndDate { get; set; }
}

[AutoInit]
public static class WorkPackageFileType
{
    public static readonly FileTypeSymbol ReportFile;
    public static readonly FileTypeSymbol Attachment;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectWorkPackageTemplateEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Project { get; set; }

    public Lite<WordTemplateEntity> Template { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Project}");
}

[AutoInit]
public static class ProjectWorkPackageTemplateOperation
{
    public static readonly ExecuteSymbol<ProjectWorkPackageTemplateEntity> Save;
    public static readonly DeleteSymbol<ProjectWorkPackageTemplateEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class WorkPackageSyncEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    public DateTime SyncTime { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Project} {SyncTime.ToShortDateString()}");
}

[AutoInit]
public static class WorkPackageSyncOperation
{
    public static readonly ExecuteSymbol<WorkPackageSyncEntity> Save;
    public static readonly DeleteSymbol<WorkPackageSyncEntity> Delete;
}

public class WorkPackageSyncModel : ModelEntity
{
    public DateTime StartTime { get; set; }
    public DateTime LastSyncTime { get; set; }
    public ProjectSynchronizationType SyncType { get; set; }
    [PreserveOrder, NoRepeatValidator]
    public MList<WPSyncConflictEmbedded> Conflicts { get; set; } = [];
}

public class WPSyncConflictEmbedded : EmbeddedEntity
{
    public Lite<ProjectWorkPackageEntity> WorkPackage { get; set; }
    public DateTime WPUpdatedOn { get; set; }
    public string IssueKey { get; set; }
    public DateTime IssueUpdatedOn { get; set; }
    public SyncSource Source { get; set; }
}

public enum SyncSource
{
    Agile360,
    JIRA,    
    TFS
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class WPSyncConfigurationEntity : Entity
{
    public WPSyncConfigurationEntity()
    {
        BindParent();
    }

    [UniqueIndex]
    public Lite<ProjectEntity> Project { get; set; }

    public Lite<ProjectPlanEntity> ProjectPlan { get; set; }

    [BindParent]
    public WPCustomFieldConfigurationEmbedded? JIRA { get; set; }
    [BindParent]
    public WPCustomFieldConfigurationEmbedded? TFS { get; set; }
    [BindParent]
    public WPCustomFieldConfigurationEmbedded? GitLab { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(JIRA))
        {
            if(JIRA == null && TFS == null && GitLab == null)
                return WorkPackageMessage.AllConfigurationAreEmptyAtLeastOneOfThemShouldBeSet.NiceToString();
        }

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class WPSyncConfigurationOperation
{
    public static readonly ExecuteSymbol<WPSyncConfigurationEntity> Save;
    public static readonly DeleteSymbol<WPSyncConfigurationEntity> Delete;
}

public class WPCustomFieldConfigurationEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100)]
    public string WorkPackageIDField { get; set; }

    [StringLengthValidator(Max = 100)]
    public string IsWorkPackageField { get; set; }

    [StringLengthValidator(Max = 100)]
    public string PurposeField { get; set; }

    [StringLengthValidator(Max = 100)]
    public string ProgressField { get; set; }

    [StringLengthValidator(Max = 100)]
    public string StartDateField { get; set; }

    [StringLengthValidator(Max = 100)]
    public string EndDateField { get; set; }

    [BindParent]
    [PreserveOrder, NoRepeatValidator]
    public MList<WPTypeMapEmbedded> WPTypes { get; set; } = [];

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(WPTypes))
        {
            var types = Enum.GetValues<WorkPackageType>().Where(type => WPTypes.None(wpt => wpt.WorkPackageType == type)).ToList();
            if(types.Count > 0)
                return WorkPackageMessage.ThereIsNotAnyMappingFor0.NiceToString(types.ToString(", "));
        }

        return base.PropertyValidation(pi);
    }
}

public class WPTypeMapEmbedded : EmbeddedEntity
{
    public WorkPackageType WorkPackageType { get; set; }
    
    public bool IsNotMapped { get; set; }

    [StringLengthValidator(Max = 30)]
    public string? MappedTo { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(MappedTo) && MappedTo.IsNullOrEmpty() && !IsNotMapped)
            return ValidationMessage._0IsMandatoryWhen1IsNotSet.NiceToString(pi.NiceName(), ReflectionTools.GetPropertyInfo(() => IsNotMapped).NiceName());

        return base.PropertyValidation(pi);
    }
}

public class WPMoveModel : ModelEntity
{
    public PSCMoveTo MoveTo { get; set; }
    public Lite<ProjectWorkPackageEntity> Sibling { get; set; }
}

public enum PlannerView
{
    Manual,
    Effort,
    Baseline
}

public class ProjectPlannerModel : ModelEntity
{
    public PlannerView SelectedView { get; set; }

    public Lite<PlanBaselineEntity>? CompareWith { get; set; }
    
    public bool EarliestPossibleEnd { get; set; }
}

public class WorkPackageImportModel : ModelEntity
{
    public Lite<ProjectPlanEntity> ProjectPlan { get; set; }

    public FileEmbedded File { get; set; }
}

public class WorkPackageImportResultModel : ModelEntity
{
    public int ImportedCount { get; set; }

    public int AlreadyExistsCount { get; set; }

    public int ErrorCount { get; set; }

    public List<string> Errors { get; set; } = [];
}


public class ProjectPlanMixin : MixinEntity
{
    ProjectPlanMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<ProjectPlanEntity>? DefaultPlan { get; set; }
}

public enum PlannerHelpMessage
{
    ControlHelp,
    TimeLine,
    ControllingTheTimeline,
    ChangingTheView,
    MovingTheTimeline,
    AdditionalElements,
    [Description("The timeline displays the current project period and automatically adjusts its display to the available screen width. Depending on the {0} level, it can be displayed in different views: quarterly, monthly, calendar week, or daily view.")]
    TimeLineDisplayIntro0,
    [Description("The timeline view can be adjusted using the {0} function.")]
    TheTimeLineViewCanBeAdjustedUsingThe0Function,
    Zooming,
    [Description("{0} in")]
    _0In,
    [Description("{0} out")]
    _0Out,
    [Description("{0} allows for an increasingly detailed display, down to the daily view.")]
    TimeLineZoomingIn0,
    [Description("{0} provides a higher-level overview, such as the quarterly view, which displays a longer period of time.")]
    TimeLineZoomingOut0,
    [Description("The timeline can be moved horizontally by holding down the left mouse button. Moving the mouse to the left or right allows you to navigate forward and backward in time.")]
    TimeLineMoveHorizontally,
    [Description("Milestones and events can also be visualized on the timeline:")] 
    MilestonesAndEventsCanAlsoBeVisualizedOnTheTimeline,
    [Description("Events are displayed below the timeline and highlighted by a line marking in the corresponding time period.")]
    EventsAreDisplayedBelowTheTimelineAndHighlightedByALineMarkingInTheCorrespondingTimePeriod,
    [Description("For milestones, a flag with a dashed line appears, extending across the entire height of the timeline and the work packages displayed.")]
    MileStoneFlag,
    [Description("The timeline can be enlarged using the button {0} to the left of the timeline.If the timeline is already enlarged, it can be reduced again using the {1} button.")]
    TimeLineEnlarge0Reduce1,
}
