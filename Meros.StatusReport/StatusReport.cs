using Meros.Project;
using Meros.Project.Customers;
using Meros.Protocol;
using Signum.Alerts;
using Signum.Files;
using Signum.Mailing.Templates;
using Signum.Word;

namespace Meros.StatusReport;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class StatusReportEntity : Entity
{
    public DateOnly ReportDate { get; set; } = Clock.Today;

    public bool IsLast { get; private set; }

    public Lite<IDomainEntity> Domain { get; set; }

    public Lite<Entity>? Customer { get; set; }
    
    public ProjectOverallProgressEmbedded LastOverallProgress { get; set; }
    
    public ProjectOverallProgressEmbedded OverallProgress { get; set; }

    [AutoExpandSubTokens(false)]
    public ProjectProgressStatusEmbedded Budget { get; set; }

    [AutoExpandSubTokens(false)]
    public ProjectProgressStatusEmbedded Scope { get; set; }

    [AutoExpandSubTokens(false)]
    public ProjectProgressStatusEmbedded TimeLine { get; set; }

    [AutoExpandSubTokens(false)]
    public ProjectProgressStatusEmbedded Resources { get; set; }

    [AutoExpandSubTokens(false)]
    public ProjectProgressStatusEmbedded RisksAndIssues { get; set; }

    [AutoExpandSubTokens(false)]
    public ProjectProgressStatusEmbedded Dependencies { get; set; }

    [NotNullValidator(DisabledInModelBinder = true)]
    public ConsumedTimeStatisticsEmbedded ConsumedTime { get; set; }
    public ConsumedCostStatisticsEmbedded? ConsumedCost { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RiskOrIssueEmbedded> TopRisksAndIssues { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<MilestoneEmbedded> RecentMilestones { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<CompletedActivityEmbedded> LastImportantActivities { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<NextActivityEmbedded> NextImportantActivities { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectStatusReportEmbedded> ProjectStatusReports { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<PendingDecisionEmbedded> PendingDecisions { get; set; } = [];

    [DefaultFileType(nameof(ProjectStatusReportFileType.ProjectStatusReport), nameof(ProjectStatusReportFileType))]
    public FilePathEmbedded? GeneratedFile { get; set; }

    public bool AddOrderPositionsToReport { get; set; }
    
    public bool IncludeNonBillableOrderPositions { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Domain} / {ReportDate.ToShortDateString()}");
}

[AutoInit]
public static class StatusReportOperation
{
    public static readonly ConstructSymbol<StatusReportEntity>.From<IDomainEntity> NewStatusReport;
    public static readonly ConstructSymbol<StatusReportEntity>.From<StatusReportEntity> Clone;
    public static readonly ExecuteSymbol<StatusReportEntity> Save;
    public static readonly ExecuteSymbol<StatusReportEntity> RecalculateTimeAndCost;
    public static readonly ExecuteSymbol<StatusReportEntity> GenerateFile;
    public static readonly ExecuteSymbol<StatusReportEntity> SendEmail;
    public static readonly ExecuteSymbol<MeetingProtocolEntity> AttachNewestStatusReport;
    public static readonly ExecuteSymbol<StatusReportEntity> ExportToExcel;
    public static readonly DeleteSymbol<StatusReportEntity> Delete;
}

public class ProjectOverallProgressEmbedded : EmbeddedEntity
{
    public ProgressType Status { get; set; }

    [NumberBetweenValidator(0, 1), Format("p")]
    public decimal Progress { get; set; }

    [StringLengthValidator(Max = 200), XmlStringValidator]
    public string Comment { get; set; }

    public ProjectOverallProgressEmbedded Clone() =>
      new ProjectOverallProgressEmbedded
      {
          Status = Status,
          Progress = Progress,
          Comment = Comment
      };
}


public class ProjectProgressStatusEmbedded : EmbeddedEntity
{
    public ProgressType Status { get; set; }

    public ProgressType LastStatus { get; set; }

    [StringLengthValidator(Max = 200), XmlStringValidator]
    public string? Comment { get; set; }

    public ProgressType? TempReportingLastStatus { get; set; }
    public ProgressType? TempReportingStatus { get; set; }

    [StringLengthValidator(Max = 200), XmlStringValidator]
    public string? TempReportingComment { get; set; }

    [StringLengthValidator(Max = 200), XmlStringValidator]
    public string? TempReportingReason { get; set; }

    [AutoExpressionField]
    public ProgressType TempOrRealStatus => As.Expression(() => TempReportingStatus ?? Status);

    [AutoExpressionField]
    public string? TempOrRealComment => As.Expression(() => TempReportingComment ?? Comment);

    public ProjectProgressStatusEmbedded Clone() =>
        new ProjectProgressStatusEmbedded
        {
            Status = Status,
            LastStatus = Status,
            Comment = Comment,

            TempReportingStatus = TempReportingStatus,
            TempReportingLastStatus = TempReportingLastStatus,
            TempReportingComment = TempReportingComment,
            TempReportingReason = TempReportingReason,
        };

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(TempReportingReason) && TempReportingReason.IsNullOrEmpty() && TempReportingStatus.HasValue)
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());

        if (pi.Name == nameof(TempReportingComment) && TempReportingComment.IsNullOrEmpty() && TempReportingStatus.HasValue)
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());

        return base.PropertyValidation(pi);
    }
}

public enum RiskOrIssueType 
{
    Risk,
    Issue,
}


public class RiskOrIssueEmbedded : EmbeddedEntity
{
    public RiskOrIssueType Type { get; set; }

    [StringLengthValidator(Min=3, Max = 150), XmlStringValidator]
    public string RiskOrIssue { get; set; }

    [StringLengthValidator(Min=3, Max = 150), XmlStringValidator]
    public string MitigationMeasure { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal? Probability { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal? Impact { get; set; }

    public RiskOrIssueEmbedded Clone() =>
       new RiskOrIssueEmbedded
       {
           Type = Type,
           RiskOrIssue = RiskOrIssue,
           MitigationMeasure = MitigationMeasure,
           Probability = Probability,
           Impact = Impact
       };
}

public enum MilestonePriority
{
    Low,
    Medium,
    High
}

public class MilestoneEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Min = 3, Max = 150), XmlStringValidator]
    public string Milestone { get; set; }

    [NotNullValidator, ForceNotNullable]
    public DateOnly? TargetDate { get; set; }

    public DateOnly? ActualDate { get; set; }
    
    [StringLengthValidator(Max = 200), XmlStringValidator]
    public string? Comment { get; set; }

    public MilestonePriority? Priority { get; set; }
    public Lite<MilestoneEntity>? LinkedMilestone { get; set; }

    public MilestoneEmbedded Clone() =>
      new MilestoneEmbedded
      {
          Milestone = Milestone,
          TargetDate = TargetDate,
          ActualDate = ActualDate,
          Comment = Comment,
          Priority = Priority,
          LinkedMilestone = LinkedMilestone
      };
}

public class CompletedActivityEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Min = 3, Max = 150), XmlStringValidator]
    public string Activity { get; set; }

    public DateOnly? CompletedOn { get; set; }
}

public class NextActivityEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Min = 3, Max = 150), XmlStringValidator]
    public string Activity { get; set; }

    public DateOnly? TargetDate { get; set; }
}

public class ProjectStatusReportEmbedded : EmbeddedEntity
{
    public Lite<StatusReportEntity> ProjectStatusReport { get; set; }
    [StringLengthValidator(Max = 200), XmlStringValidator]
    public string? Comment { get; set; }
}

public class PendingDecisionEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Min = 3, Max = 150), XmlStringValidator]
    public string Description { get; set; }

    [ImplementedBy(typeof(MemberEntity), typeof(ExternalMemberEntity))]
    public Lite<IDomainMember> Responsible { get; set; }

    public DateOnly? Date { get; set; }

    [StringLengthValidator(Max = 150), XmlStringValidator]
    public string? Comment { get; set; }

    public PendingDecisionEmbedded Clone() =>
      new PendingDecisionEmbedded
      {
          Description = Description,
          Responsible = Responsible,
          Comment = Comment,
          Date = Date
      };
}

public class ConsumedTimeStatisticsEmbedded : EmbeddedEntity
{
    [Unit("hrs")]
    public decimal? MaxTime { get; set; }
    [Unit("hrs")]
    public decimal ConsumedTime { get; set; }
    [Unit("hrs")]
    public decimal BilledTime { get; set; }

    internal ConsumedTimeStatisticsEmbedded Clone() => new ConsumedTimeStatisticsEmbedded
    {
        MaxTime = MaxTime,
        ConsumedTime = ConsumedTime,
        BilledTime = BilledTime
    };
}

public class ConsumedCostStatisticsEmbedded : EmbeddedEntity
{
    [Unit("€")]
    public decimal? MaxCost { get; set; }
    [Unit("€")]
    public decimal ConsumedCost { get; set; }
    [Unit("€")]
    public decimal BilledCost { get; set; }

    internal ConsumedCostStatisticsEmbedded Clone() => new ConsumedCostStatisticsEmbedded
    {
        MaxCost = MaxCost,
        ConsumedCost = ConsumedCost,
        BilledCost = BilledCost
    };
}

[AutoInit]
public static class ProjectStatusReportFileType
{
    public static readonly FileTypeSymbol ProjectStatusReport;
}


[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class StatusReportTemplateEntity : Entity
{    
    public Lite<ProjectEntity> Domain { get; set; }

    public Lite<Entity>? Customer { get; set; }
 
    public Lite<WordTemplateEntity> Template { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Customer} {Domain}");
}

[AutoInit]
public static class StatusReportTemplateOperation
{
    public static readonly ExecuteSymbol<StatusReportTemplateEntity> Save;
    public static readonly DeleteSymbol<StatusReportTemplateEntity> Delete;
}


public enum StatusReportMessage
{
    ProjectStatusOverview,
    KeyProjectIndicators,
    TopRisksAndIssues,
    RecentMilestones,
    KeyIndicator,
    ImportantActivitiesInTheLastTwoWeeks,
    ImportantActivitiesInTheNextTwoWeeks,
    [Description("Pending Decisions / Open Items / Information")]
    PendingDecisionsOpenItemsInformation, 
    InvalidPresentationFormat,
    [Description("Alternative text for {0} is not set!")]
    AlternativeTextFor0IsNotSet,
    ProgressFromLast,
    ReportTemplate,
    LastStatusReport,
    FirstAssignATemplateToThisProject,
    NoComment,
    Next,
    Previous,
    ReportDate,
    ImportFromRisks,
    ImportFromMilestones,
    ImportFromProtocolPoints,
    ThereIsNotAnyProjectStatusReportForThisProject,
    PleaseFirstGenerateTheReportFile,
    StatusReportEmailTemplateIsNotConfigured,
    GenerateStatusReportFirst,
    StatusReportTemplateNotFound,

    NoReportFound,
    SourceNotUpdated,
    UpdateInTheFutureAvailable,

    [Description("(Last report date {0})")]
    LastReportDate0,
    AggregateChildrens,
    Reason,
    Simple,
    Full,
    Progress,
    ProgressFromLastStatusReport,
    Budget,
    UpdateOverallProgress,
    ExportToExcel,
    Comment,
    StatusReportFileAlreadyIsAttached
}

[AutoInit]
public static class StatusReportAlert
{
    public static readonly AlertTypeSymbol NewStatusReportIsCreated;
}

public enum StatusReportAlertMessage
{
    [Description("New status report for [Target] is available.")]
    NewStatusReportForTargetIsAvailable,
}

public enum SpecialUserQueryType
{
    StatusReport,
}

[AutoInit]
public static class SpecialUserQueryPermission
{
    public static PermissionSymbol ChangeSpecialUserQuery;
}

public class UserQueryMixin : MixinEntity
{
    UserQueryMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [UniqueIndex]
    public SpecialUserQueryType? SpecialUserQuery { get; set; }
}

public class DomainStatusReportMixin : MixinEntity
{
    DomainStatusReportMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<EmailTemplateEntity>? StatusReportEmailTemplate { get; set; }
}

public class DomainRoleStatusReportMixin : MixinEntity
{
    DomainRoleStatusReportMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public bool AlertForNewChildStatusReport { get; set; }
}

