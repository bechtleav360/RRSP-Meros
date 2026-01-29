using Meros.PlanningProject.Base;
using Meros.Project;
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

    public Lite<LabelEntity>? Label { get; set; }
}

[AutoInit]
public static class DayPlanOperation
{
    public static readonly ExecuteSymbol<DayPlanEntity> Save;
    public static readonly ExecuteSymbol<HolidayCalendarEntity> SyncPlans;
    public static readonly ExecuteSymbol<HolidayCalendarEntity> AddPublicHolidays;
    public static readonly DeleteSymbol<DayPlanEntity> Delete;
}

public class UserPlanningModel : ModelEntity
{
    public Lite<UserEntity> User { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }
}

public class NewUserPlanningModel : ModelEntity
{
    [ImplementedBy(typeof(ProjectEntity), typeof(ProgramEntity), typeof(PortfolioEntity))]
    public Lite<IDomainEntity> Domain { get; set; }
}

public class ResourcePlanModel : ModelEntity
{
    [ImplementedBy(typeof(UserEntity), typeof(PlanningGroupEntity), typeof(ProjectEntity))]
    public Lite<Entity> UserOrGroup { get; set; }

    public string ViewType { get; set; }

    public ResourcePlanValueType ValueType { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public bool ShowWorkLog { get; set; }

    public bool ShowBillable { get; set; }

    public bool ShowForecast { get; set; }
}

public class AbsenceOverviewModel : ModelEntity
{
    public Lite<UserEntity>? User { get; set; }
    public Lite<PlanningGroupEntity>? UserGroup { get; set; }
    public Lite<ProjectEntity>? Project { get; set; }
    public OrganizationalUnitEntity? OrganizationalUnit { get; set; }
    public Lite<PracticeEntity>? Practice { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }
}

public class ResourcePlanRequest : ModelEntity
{
    [ImplementedBy(typeof(UserEntity), typeof(PlanningGroupEntity), typeof(ProjectEntity))]
    public Lite<Entity> UserOrGroup { get; set; }

    public ResourcePlanValueType ValueType { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }
}



public class UserWorkLoadModel : ModelEntity
{
    [ImplementedBy(typeof(UserEntity), typeof(PlanningGroupEntity))]
    public Lite<Entity>? UserOrGroup { get; set; }

    public OrganizationalUnitEntity? OrganizationalUnit { get; set; }

    public string ViewType { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }
}

[InTypeScript(true)]
[DescriptionOptions(DescriptionOptions.Members | DescriptionOptions.Description)]
public enum ResourcePlanViewType
{
    Daily,
    Weekly,
    Monthly,
}

public enum ResourcePlanValueType
{
    TotalHours,
    [Description("Total days (TotalHours / 8)")]
    TotalDays,
    [Description("Typical day (TotalHours / (Persons * Days))")]
    TypicalDay,
}



public enum ResourcePlanMessage
{
    ApplyFilters,
    GetDefault,
    SavePlans,
    UnsavedPlans,
    [Description("There are some unsaved plans, continue anyway?")]
    ThereAreSomeUnsavedPlansContinueAnyway,
    [Description("Lose changes and continue")]
    LoseChangesAndContinue,
    AddProjects,
    RemoveProject,
    ShowUsers,
    HideUsers,
    OtherProjects,
    RemoveProjectFromGroup,
    [Description("Are you sure, you want to remove {0} project from {1} group?")]
    AreYouSureYouWantToRemove0ProjectFrom1Group,
    ProjectsCanNotHavePlannedTimeOnHolidays,
    OtherAbsenceTimeCanNotSetOnHolidays,
    OutlookVacationsAreSyncedWithYourPlan,
    SyncOutlookVacations,
    HolidayAndAbsences,
    ExportToExcel,
    [Description("From {0} to {1}")]
    From0To1,
    SumInHours,
    SumInDays,
    [Description("PD in days")]
    PDInDays,
    TimePerWeek,
    ExportIsPossibleOnlyWhenViewTypeIsMonthlyAndValueTypeIsNotTypicalDay,
    AverageDailyRateIsNotDefined,
    [Description("Average daily rate is {0} €")]
    AverageDailyRateIs0,
    ResourcePlanning,
    WorkLoads,
    ShowFilter,
    HideFilter,
    [Description("Public Holidays {0}")]
    PublicHolidays0,
    [Description("These are projects that are currently being planned, such as projects that arise from winning tenders.")]
    TheseAreProjectsThatAreCurrentlyBeingPlannedSuchAsProjectsThatAriseFromWinningTenders,
    AbsenceOverview,
    ResourcePlanTableForProjects,
    CollapseDetails,
    ExpandDetails,
    OptionsForProjectMember,

    ActiveProjects,
    TotalItems,
    OnTrack,
    Previous,
    Next,


}

public enum UserPlanMessage
{
    OpenForWork,
    PlanSelected,
    Overtime,
    [Description("Please select how many hours for {0} you plan on the selected day(s)")]
    PleaseSelectHowManyHoursFor0YouPlanOnTeSelectedDays,
}


[DescriptionOptions(DescriptionOptions.Members)]
public enum VacationChange
{
    Inserted,
    Updated,
    Deleted,
    NoChange,
}

[DescriptionOptions(DescriptionOptions.Members)]
public enum PublicHolidays
{
    [Description("New Year's Day")]
    NewYearsDay,
    GoodFriday,
    EasterMonday,
    LabourDay,
    AscensionDay,
    WhitMonday,
    CorpusChristi,
    DayOfGermanUnity,
    AllSaintsDay,
    ChristmasDay,
    [Description("2nd Day Of Christmas")]
    _2ndDayOfChristmas,
}

[AutoInit]
public static class PublicHolidayTask
{
    public static SimpleTaskSymbol SyncWorkLogs;
}
