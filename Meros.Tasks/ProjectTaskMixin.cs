using Signum.Utilities.Reflection;
using System.Text.RegularExpressions;

namespace Meros.Tasks;


public class ProjectTaskMixin : MixinEntity
{
    ProjectTaskMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [StringLengthValidator(Min = 1, Max = 10)]
    public string ProjectPrefix { get; set; }

    [UniqueIndex(AllowMultipleNulls = true)]
    public Guid? TfsLegacyId { get; set; }

    public SyncIntegrationEmbedded? SyncIntegration { get; set; }

    [NoRepeatValidator, PreserveOrder]
    public MList<LabelTypeEntity> LabelTypes { get; set; } = new MList<LabelTypeEntity>();

    public bool WorkLogCommentMandatory { get; set; }

    public bool ShareWorkLogsBetweenMembers { get; set; }

    public bool AddNewUsersAutomatically { get; set; }

    public bool HidePriority { get; set; }

    public bool ComplexTaskCreate { get; set; }

    [Unit("hrs before"), Format("0.00")]
    public double DueDateDanger { get; set; } = 5 * 24;

    [Unit("hrs before"), Format("0.00")]
    public double DueDateWarning { get; set; } = 30 * 24;

    public bool TrackTaskAssignedLogs { get; set; }

    [Description("Don't show in MyProjects drop down menu")]
    public bool DontShowInMyProjectsDropDownMenu { get; set; }

    [Description("Align new WorkLogs to slots of 15 mins")]
    public bool AlignNewWorklogsToSlotsOf15Mins { get; set; }

    public bool AllowCreateWorkLogOnClosedTask { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(ProjectPrefix))
        {
            if (!Regex.IsMatch(ProjectPrefix, @"^[A-Z]+$"))
            {
                return ValidationMessage._0DoesNotHaveAValid1Format.NiceToString(pi.NiceName(), "Uppercase Letters");
            }
        }

        return base.PropertyValidation(pi);
    }
}


public class SyncIntegrationEmbedded : EmbeddedEntity
{
    public ProjectSynchronizationType SynchronizationType { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Url { get; set; }

    [StringLengthValidator(Max = 100)]
    public string ProjectName { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Domain { get; set; }

    public long? GroupId { get; set; }
    public long? EpicInternalId { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(GroupId) && (!GroupId.HasValue || GroupId.Value == 0) && SynchronizationType == ProjectSynchronizationType.GITLAB)
            return ValidationMessage._0IsMandatoryWhen1IsSetTo2.NiceToString(pi.NiceName(), 
                    ReflectionTools.GetPropertyInfo((SyncIntegrationEmbedded s) => s.SynchronizationType).NiceName(), ProjectSynchronizationType.GITLAB.NiceToString());

        if (pi.Name == nameof(EpicInternalId) && (!EpicInternalId.HasValue || EpicInternalId.Value == 0) && SynchronizationType == ProjectSynchronizationType.GITLAB)
            return ValidationMessage._0IsMandatoryWhen1IsSetTo2.NiceToString(pi.NiceName(),
                    ReflectionTools.GetPropertyInfo((SyncIntegrationEmbedded s) => s.SynchronizationType).NiceName(), ProjectSynchronizationType.GITLAB.NiceToString());

        return base.PropertyValidation(pi);
    }
}

public enum ProjectSynchronizationType
{
    TFS,
    JIRA,
    GITLAB,
}
