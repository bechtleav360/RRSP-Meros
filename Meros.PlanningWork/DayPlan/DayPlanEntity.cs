using Meros.PlanningProject.Base;
using Meros.Project;
using Meros.Project.Portfolio;
using Meros.Project.Program;
using Meros.Tasks;
using Signum.Authorization;
using Signum.Scheduler;

namespace Meros.PlanningWork.DayPlan;

[EntityKind(EntityKind.Main, EntityData.Transactional), PluralDescription("Day Plans")]
public class DayPlanEntity : Entity
{
    public DateOnly Date { get; set; }

    public Lite<UserEntity> User { get; set; }

    [Unit("Hours"), NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 0)]
    public decimal AvailableTime { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<DomainPlanEmbedded> DomainPlans { get; set; } = new MList<DomainPlanEmbedded>();

    public bool IsHolidayFromCalendar { get; set; }

    public decimal OutlookAbsenceTime { get; set; }

    [Unit("Hours")]
    public decimal OtherAbsenceTime { get; set; }

    [Unit("Hours")]
    public decimal OpenForWorkTime { get; set; }

    [Unit("Hours")]
    public decimal RemainingTime { get; set; }

    [AutoExpressionField]
    public decimal EffectiveAvailableTime => As.Expression(() => (Date.DayOfWeek == DayOfWeek.Saturday || Date.DayOfWeek == DayOfWeek.Sunday || IsHolidayFromCalendar ? 0 : 
        AvailableTime - OutlookAbsenceTime - OtherAbsenceTime));

    [AutoExpressionField]
    public decimal CalculateReminingTime => As.Expression(() => EffectiveAvailableTime - OpenForWorkTime - DomainPlans.Sum(a => a.Time));

    protected override void PreSaving(PreSavingContext ctx)
    {
        if (IsHolidayFromCalendar || Date.DayOfWeek == DayOfWeek.Saturday || Date.DayOfWeek == DayOfWeek.Saturday)
        {
            OutlookAbsenceTime = 0;
            OtherAbsenceTime = 0;
        }

        RemainingTime = CalculateReminingTime;

        base.PreSaving(ctx);
    }

    public bool IsTrivial()
    {
        return DomainPlans.Count == 0 && OpenForWorkTime == 0 && OtherAbsenceTime == 0 && OutlookAbsenceTime == 0 && !IsHolidayFromCalendar;
    }
}

public class DomainPlanEmbedded : EmbeddedEntity
{
    [Unit("Hours"), NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 0)]
    public decimal Time { get; set; }

    public Lite<IDomainEntity> Domain { get; set; }

    public Lite<TaskLabelEntity>? Label { get; set; }
}

[AutoInit]
public static class DayPlanOperation
{
    public static readonly ExecuteSymbol<DayPlanEntity> Save;
    public static readonly ExecuteSymbol<HolidayCalendarEntity> SyncPlans;
    public static readonly DeleteSymbol<DayPlanEntity> Delete;
}

public class UserPlanningModel : ModelEntity
{
    public Lite<UserEntity> User { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public PlanningColorBy ColorBy { get; set; }
}

public class NewUserPlanningModel : ModelEntity
{
    [ImplementedBy(typeof(ProjectEntity), typeof(ProgramEntity), typeof(PortfolioEntity))]
    public Lite<IDomainEntity> Domain { get; set; }
}

public class UserPlanningRequest : ModelEntity
{
    public Lite<UserEntity> User { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }
}

public class OverviewPlanRequest : ModelEntity
{
    [ImplementedBy(typeof(UserEntity), typeof(PlanningGroupEntity), typeof(OrganizationalUnitEntity))]
    public Lite<Entity> UserOrGroup { get; set; }
    
    public OverviewViewType ViewType { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }
}

public class UserWorkLoadModel : ModelEntity
{
    [ImplementedBy(typeof(UserEntity), typeof(PlanningGroupEntity), typeof(OrganizationalUnitEntity))]
    [Description("User, Group, Project or OU")]
    public Lite<Entity>? UserOrGroup { get; set; }

    public OverviewViewType ViewType { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public PlanningColorBy ColorBy { get; set; }
}

public enum PlanningColorBy
{
    Project,
    TypicalOrderType
}

[InTypeScript(true)]
[DescriptionOptions(DescriptionOptions.Members | DescriptionOptions.Description)]
public enum OverviewViewType
{
    Weekly,
    Monthly,
}

public enum WorkLoadMessage
{
    WorkLoads,
    Previous,
    Next,
    AbsenceOverview,
    ShowFilter,
    HideFilter,
    [Description("Public Holidays {0}")]
    PublicHolidays0,
    OutlookVacationsAreSyncedWithYourPlan,
    [Description("You can select date ranges by dragging with the mouse. Hold {0} to add multiple selections.")]
    YouCanSelectDateRangesByDraggingWithTheMouseHold0ToAddMultipleSelections,
    [Description("Legend:")]
    Legend,
    [Description("Show less")]
    ShowLess,
    [Description("View all ({0})")]
    ViewAll0,
}

public enum UserPlanMessage
{
    Absence,
    WeekendsAndHolidays,
    RemainingTime,
    OpenForWork,
    PlanSelected,
    Overtime,
    [Description("Please select how many hours for {0} you plan on the selected day(s)")]
    PleaseSelectHowManyHoursFor0YouPlanOnTeSelectedDays,
    WN,
    [Description("User Planning")]
    UserPlanning,
    [Description("0 Selected Dates")]
    ZeroSelectedDates,
    [Description("{0} Selected Dates")]
    _0SelectedDates,
    [Description("Negative")]
    Negative,
    [Description("More than 24h per day :)")]
    MoreThan24hPerDay,
    [Description("Week is partially planned")]
    WeekIsPartiallyPlanned,
    [Description("Week is not planned")]
    WeekIsNotPlanned,
    Add,
    Replace,
}


[DescriptionOptions(DescriptionOptions.Members)]
public enum VacationChange
{
    Inserted,
    Updated,
    Deleted,
    NoChange,
}



[AutoInit]
public static class PublicHolidayTask
{
    public static SimpleTaskSymbol SyncWorkLogs;
}
