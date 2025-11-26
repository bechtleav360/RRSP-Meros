using Meros.Project;
using Meros.Project.Orders;
using Meros.Tasks;
using Meros.WorkLogs.Documents;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Scheduler;
using Signum.Utilities.Reflection;

namespace Meros.WorkLogs;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class WorkLogEntity : Entity
{
    static WorkLogEntity()
    {
        Validator.PropertyValidator((WorkLogEntity wl) => wl.DurationMinutes).IsApplicableValidator<NumberBetweenValidatorAttribute>(wl => wl.LegacyId == null);
        Validator.PropertyValidator((WorkLogEntity wl) => wl.Duration).IsApplicableValidator<NumberBetweenValidatorAttribute>(wl => wl.LegacyId == null);
    }

    [UniqueIndex]
    public Guid? LegacyId { get; set; }

    public DateTime CreationDate { get; set; } = Clock.Now;

    public Lite<UserEntity> User { get; set; }

    public Lite<TaskEntity> Task { get; set; }

    //[DateInPastValidator]
    public DateOnly Date { get; set; }

    [TimePrecisionValidator(DateTimePrecision.Minutes)]
    public TimeOnly StartTime { get; set; }

    [TimePrecisionValidator(DateTimePrecision.Minutes)]
    public TimeOnly EndTime { get; set; }

    [StringLengthValidator(Max = 500)]
    public string Comment { get; set; }

    [StringLengthValidator(Max = 500)]
    public string? CommentOriginal { get; set; }

    public OulookEventInfoEmbedded? EventInfo { get; set; }

    [Unit("hrs"), NumberBetweenValidator(0, 8)]
    public decimal Duration { get; private set; }

    [Unit("mins"), NumberBetweenValidator(0, 480)]
    public int DurationMinutes { get; set; }

    public DayLogWarning? Warning { get; set; }

    public bool Align15Mins { get; set; }

    public BillableEmbedded? Billable { get; set; }

    [AutoExpressionField]
    public bool IsExtension => As.Expression(() => false);

    public WorkLogState State { get; set; }

    public Lite<UserEntity>? AssessedBy { get; set; }

    [StringLengthValidator(Min=3, Max = 200, MultiLine = true)]
    public string? RejectComment { get; set; }

    public bool CreatedByAbsenceTime { get; set; }

    protected override void PreSaving(PreSavingContext ctx)
    {
        base.PreSaving(ctx);
        DurationMinutes = (int)(EndTime - StartTime).TotalMinutes + (EndTime == TimeOnly.MinValue ? 1440 : 0);
        Duration = DurationMinutes / 60.0m;
    }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(EndTime))
        {
            if (EndTime != TimeOnly.MinValue && (EndTime < StartTime || LegacyId == null && EndTime == StartTime))
                return ValidationMessage._0ShouldBe12.NiceToString(pi.NiceName(), ComparisonType.GreaterThan.NiceToString(), NicePropertyName(() => StartTime));

            if (Align15Mins && EndTime.Minute % 15 > 0)
                return WorkLogMessage._0ShouldBeAliginedBy15Mins.NiceToString(pi.NiceName());
        }

        if (pi.Name == nameof(StartTime))
        {
            if (Align15Mins && StartTime.Minute % 15 > 0)
                return WorkLogMessage._0ShouldBeAliginedBy15Mins.NiceToString(pi.NiceName());
        }

        if (pi.Name == nameof(Date))
        {
            using (AuthLogic.Disable())
            {
                var op = Billable?.OrderPosition.Retrieve();
                if (op != null && op.BookableFrom.HasValue && Date < op.BookableFrom)
                    return WorkLogMessage.OrderPositionBookableFromDoesntAllowToBookBefore0.NiceToString(op.BookableFrom.ToString());

                if (op != null && op.BookableTo.HasValue && Date > op.BookableTo)
                    return WorkLogMessage.OrderPositionBookableToDoesntAllowToBookAfter0.NiceToString(op.BookableTo.ToString());
            }
        }
        
        return base.PropertyValidation(pi);
    }

    protected override bool IsPropertyReadonly(PropertyInfo pi)
    {
        if (pi.Name == nameof(Warning))
            return true;

        return base.IsPropertyReadonly(pi);
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Date.ToShortDateString()} {User} {Duration:F2}Hs");
}

public class BillableEmbedded : EmbeddedEntity
{
    public Lite<OrderProjectEntity> Order { get; set; }

    public Lite<OrderPositionEntity> OrderPosition { get; set; }

    public Lite<OrderTimeCategoryEntity> TimeCategory { get; set; }

    public Lite<BillingDocumentEntity>? Document { get; set; }
}

public class OulookEventInfoEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 300), DbType(CollationSqlServer = "Latin1_General_CS_AS", CollationPostgres_AvoidToLower = true)]
    public string EventID { get; set; }

    [StringLengthValidator(Max = 300), DbType(CollationSqlServer = "Latin1_General_CS_AS", CollationPostgres_AvoidToLower = true)]
    public string? EventSeriesMasterID { get; set; }

    [StringLengthValidator(Max = 300), Description("iCalUId")]
    public string? ICalUId { get; set; }

    [StringLengthValidator(Max = 300)]
    public string Subject { get; set; }

    [StringLengthValidator(Max = 300), DbType(CollationSqlServer = "Latin1_General_CS_AS", CollationPostgres_AvoidToLower = true)]
    public string WebUrl { get; set; }
}

public enum DayLogWarning
{
    Overlapping,
    ExceedsConsecutiveTimeLimit,
    ExceedsCustomerLimitPerDay,
}

public enum WorkLogMessage
{
    OrderConsumption, //For security
    IsOverlapping,
    [Description("The worklog is not billable")]
    IsNotBillable,
    [Description("The task {0} is not billable. Check its labels or the project billable rules")]
    TheTask0IsNotBillableCheckLabelsOrProjectBillingRules,
    [Description("NOTE: You can open the work log in a new modal by pressing Ctrl-Click.")]
    NoteYouCanOpenTheWorkLogInModalByPressingCtrlClick,
    [Description("The Work hours belong to different projects")]
    TheWorkLogsBelongToDifferentProjects,

    [Description("Consumed {0}hs/{1}hs ({2}hs remaining)")]
    Consumed0From12Remaining,
    [Description("Consumed {0}hs")]
    Consumed0,
    [Description("Order consumed {0}")]
    OrderConsumed0Percent,

    [Description("{0} & Clone (same Task and Comment)")]
    _0AndClone,

    [Description("More than one task already associated with this event")]
    MoreThanOneTaskAlreadyAssociatedToThisEvent,

    [Description("Comment is mandatory in {0}")]
    CommentIsMandatoryIn0,

    WorkLogsRecursive,
    WorkedHours,
    WorkedHoursRecursive,

    [Description("Changing work logs older than {0} is not allowed")]
    ChangingWorkLogOlderThan0IsNotAllowed,
    ChangingWorkLogWithGeneratedBillingDocumentIsNotAllowed,
    ChangingWorkLogWithGeneratedDelimitationDocumentIsNotAllowed,

    [Description("{0} should be aligned by 15 mins")]
    _0ShouldBeAliginedBy15Mins,

    [Description("Translate to German")]
    TranslateToGerman,

    Billable,
    [Description("Micro / Macro")]
    MicroMacro,
    NotBillable,
    IBOF,
    Hours,
    ProgressBar,
    
    DayIsLockedSoYouCanNotManipulateAnyWorkLog,
    AlreadyApprovedByUser,
    AlreadyApproved,
    YouHaveNotBillingAccessInThisProject,
    ApprovementState,
    LockTheDay,
    UnlockTheDay,
    Locked,
    DayIsLockedAndApproved,
    ProjectDoesNotAllowToCreateWorkLogOnClosedTask,
    [Description("Order position bookable from, doesn't allow to book before {0}")]
    OrderPositionBookableFromDoesntAllowToBookBefore0,
    [Description("Order position bookable to, doesn't allow to book after {0}")]
    OrderPositionBookableToDoesntAllowToBookAfter0,
    WorkLogIsAssignedToBillableDocuments,
    YouCanNotChangeAnApprovedWorkLog,
    OnlyAllowedUsersCanCreateWorkLogOnSelectedTask,

    RejectedWorkLogs,
    [Description("The following work logs are rejected. Please edit them according to the rejection cause.")]
    TheFollowingWorkLogsAreRejectedPleaseEditThemAccorgingToTheRejectCause,

    [Description("It is not possible to record working hours that are older than 2 weeks. Please contact your Principal or Practice Lead.")]
    ItsNotPossibleToRecordWorkingHoursThatAreOlderThan2WeeksPleaseContactYourPrincipalOrPracticeLead,
    
    [Description("You have not recorded any working hours for 7 days, please catch up.")]
    YouHaveNotRecordedAnyWorkingHoursFor7DaysPleaseCatchUp,
    MissingWorkLogs,
    WorkLogModuleIsOnlyEditableInProjectDomain,

    Previous,
    Next
}

[AutoInit]
public static class WorkLogOperation
{
    public static readonly ExecuteSymbol<WorkLogEntity> Save;
    public static readonly ExecuteSymbol<WorkLogEntity> Approve;
    public static readonly ExecuteSymbol<WorkLogEntity> Reject;
    public static readonly ExecuteSymbol<WorkLogEntity> CloneForUsers;
    public static readonly ExecuteSymbol<WorkLogEntity> CloneForDates;
    public static readonly ExecuteSymbol<WorkLogEntity> RecalculateBillable;
    public static readonly ExecuteSymbol<WorkLogEntity> SetOrderPosition;

    public static readonly ExecuteSymbol<HolidayCalendarEntity> SyncWorkPlans;

    public static readonly DeleteSymbol<WorkLogEntity> Delete;

    public static readonly ConstructSymbol<TaskEntity>.FromMany<WorkLogEntity> SetBillableLabelAndRecalculate;
}

[AutoInit]
public static class WorkLogAlert
{
    public static readonly AlertTypeSymbol WorkLogCreatedForYour;
    public static readonly AlertTypeSymbol WorkLogModifiedForYour;
    public static readonly AlertTypeSymbol WorkLogDeletedForYour;
    public static readonly AlertTypeSymbol WorkLogRejected;
}

[DescriptionOptions(DescriptionOptions.Members), InTypeScript(true)]
public enum SortTasksBy
{
    SortByMyLastWorkLogs,
    SortByMyLastTaskChanges,
}

public enum WorkLogAlertMessage
{
    [Description("[Target] has been created for you")]
    TargetHasBeenCreatedForYour,

    [Description("[Target:{0}] has been deleted for you")]
    Target0HasBeenDeletedForYour,

    [Description("[Target] has been rejected")]
    TargetHasBeenRejected,
}

[DescriptionOptions(DescriptionOptions.Members), InTypeScript(true)]
public enum WorkLogBillingType
{
    Billable,
    NotBillable
}

[AutoInit]
public static class WorklogPermission
{
    public static PermissionSymbol ChangeOldWorkLogs;
    public static PermissionSymbol AssessAllWorkLogs;
    public static PermissionSymbol UnlockApprovedDay;
    public static PermissionSymbol EditLockedWorkLogs;
}

public enum BillingMessage
{
    SomeBillableWorkLogsAreAlreadyConnectedToABillingDocument,
    CreateBillableWorkLog,
    SumBillableWorkLogsDuration,
    SumBillableWorkLogsDurationDays,
    TotalCost,

    [Description("Unable to create billable work log because the comment would contain banned words: {0}")]
    UnableToCreateBillableWorkLogBecauseTheCommentWouldContainsBannedWords0,
    BillingName,
    SomeWorkLogsAreNotApproved,
    LastActionDate
}

public enum BillingQuery
{
    LogsByUserAndDate,
}

public class SyncWorkPlanModel : ModelEntity
{
    public Lite<TaskEntity> Task { get; set; }
    public DateTime CreationDate { get; set; }
    public DateOnly MinDate { get; set; }
}

[InTypeScript(true), DescriptionOptions(DescriptionOptions.Members | DescriptionOptions.Description)]
public enum BillableChangeBehaviour
{
    Ask,
    [Description("Modify all Work logs")]
    ModifyEveryWorkLogs,
    [Description("Modify Work logs that are Open (keep blocked untouched)")]
    ModifyOnlyOpenWorkLogs,
    [Description("Modify Work logs that are not billed yet (Billable log has no document)")]
    ModifyWorkLogsNotAlreadyBilled,
    [Description("Keep Work logs untouched")]
    KeepWorkLogsUntouched,
}

public enum BillableChangeMessage
{
    [Description("The task was: {0}\nbut now is: {1}\nWhat do you want to do?")]
    TheTaskWas0ButNowIs1WhatDoYouWantToDo,
    [Description("- None - ")]
    None,
}

public enum WorkLogState
{
    Draft,
    Approved,
    Rejected
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class UserDayStateEntity : Entity
{
    public Lite<UserEntity> User { get; set; }
    public DateOnly Date { get; set; }
    public bool Locked { get; set; }
}

[AutoInit]
public static class UserDayStateOperation
{
    public static readonly ExecuteSymbol<UserDayStateEntity> Save;
    public static readonly DeleteSymbol<UserDayStateEntity> Delete;
}

public class WorkLogAssessmentModel : ModelEntity
{
    [StringLengthValidator(Min = 3, Max = 200, MultiLine = true)]
    public string RejectComment { get; set; }
}

public class TaskWorkLogMixin : MixinEntity
{
    TaskWorkLogMixin(ModifiableEntity mainEntity, MixinEntity? next) : base(mainEntity, next)
    {
    }

    public TaskBudgetEmbedded? Budget { get; set; }

    public bool OnlyAllowedUsers { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> AllowedUsers { get; set; } = [];

    public bool SelectWorkLogCommentFromList { get; set; }

    public bool AvoidConsecutiveWorkLimit { get; set; }
    public bool AlwaysOnTop { get; set; }


    [StringLengthValidator(MultiLine = true)]
    public string? CommentList { get; set; }


    protected override string? PropertyValidation(PropertyInfo pi)
    {

        if (pi.Name == nameof(CommentList))
        {
            if (SelectWorkLogCommentFromList && !CommentList.HasText())
                return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(
                    pi.NiceName(),
                    NicePropertyName(() => this.SelectWorkLogCommentFromList));
        }

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class TaskBudgetAlert
{
    public static readonly AlertTypeSymbol TaskBudgetWarning;
    public static readonly AlertTypeSymbol TaskBudgetExceedsLimit;
}

public enum TaskBudgetMessage
{
    [Description("{0} can not create new Work Log for [Target], because exceeds task budget limit.")]
    _0CanNotCreateNewWorkLogForTargetBecauseExceedsTaskBudgetLimit,

    AssignedWorkLogsDuraitonIsMoreThanBudget,
    [Description("Consumed {0} hours of {1} hours task budget ({2} hours remaining)")]
    Consumed0Of1TaskBudget2Rmaining,

    [Description("Consumed {0} hours of {1} hours that assigned to [Target]")]
    Consumed0HoursOf1HoursThatAssignedToTarget,
}

public class TaskBudgetEmbedded : EmbeddedEntity
{
    [NotNullValidator(Disabled = true)]
    public Lite<UserEntity> Creator { get; set; }

    [Unit("Hrs")]
    public int Hours { get; set; }

    public bool LimitWorkLogsToBudget { get; set; }

    protected override void PreSaving(PreSavingContext ctx)
    {
        if(Creator == null)
            Creator = UserEntity.Current;

        base.PreSaving(ctx);
    }
}

public class DomainRoleWorkLogMixin : MixinEntity
{
    DomainRoleWorkLogMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public AccessLevel WorkLogs { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        var dr = (DomainRoleEntity)MainEntity;

        if (pi.Name == nameof(WorkLogs) && WorkLogs != AccessLevel.None)
            return dr.CompatibleWith(pi, (WorkLogEntity wl) => wl.Task.Entity.Domain);

        return base.PropertyValidation(pi);
    }
}

public class DomainWorkLogMixin : MixinEntity
{
    DomainWorkLogMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public bool WorkLogCommentMandatory { get; set; }

    public bool ShareWorkLogsBetweenMembers { get; set; }

    [Description("Align new WorkLogs to slots of 15 mins")]
    public bool AlignNewWorklogsToSlotsOf15Mins { get; set; }

    public bool AllowCreateWorkLogOnClosedTask { get; set; }
}
