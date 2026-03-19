using Meros.Project.Orders;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Dashboard;
using Signum.Files;

namespace Meros.Project;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class ProjectEntity : Entity, IDomainEntity
{
    [UniqueIndex]
    [StringLengthValidator(Min = 3, Max = 100), XmlStringValidator]
    public string Name { get; set; }
 
    public ProjectClassificationType? ClassificationType { get; set; }

    public Lite<UserEntity>? Manager { get; set; }

    [StringLengthValidator(Min = 3, MultiLine = true), XmlStringValidator]
    public string? Description { get; set; }

    public DomainState State { get; set; }

    public ProjectPhase? Phase { get; set; }

    public DateOnly? PlannedStartDate { get; set; }

    public DateOnly? PlannedEndDate { get; set; }

    [Unit("€")]
    public decimal AverageDailyRate { get; set; }

    public bool EnableEncryption { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? EncryptedSecret { get; set; }
    
    [DefaultFileType(nameof(ProjectFileType.ChartFile), nameof(ProjectFileType))]
    public FilePathEmbedded? OrganizationChart { get; set; }

    public Lite<DashboardEntity>? DefaultDashboard { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    protected override bool IsPropertyReadonly(PropertyInfo pi)
    {
        if (pi.Name == nameof(State))
            return true;

        return base.IsPropertyReadonly(pi);
    }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Phase))
            return (pi, Phase).IsSetOnlyWhen(State == DomainState.Active);

        if (pi.Name == nameof(Manager) && Manager != null && State == DomainState.Active && !IsNew && Manager.Members().None(m => m.Domain.Is(this)))
            return ProjectMessage.User0IsNotAMemberOfThis1YetPleaseAddHimAsAMember.NiceToString(Manager.ToString(), typeof(ProjectEntity).NiceName());

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class ProjectOperation
{
    public static readonly ExecuteSymbol<ProjectEntity> Archive;
    public static readonly ExecuteSymbol<ProjectEntity> Reactivate;
    public static readonly ExecuteSymbol<ProjectEntity> Save;
    public static readonly DeleteSymbol<ProjectEntity> Delete;
    public static readonly DeleteSymbol<ProjectEntity> DeleteWithAlternative;
}

[AutoInit]
public static class ProjectAlert
{
    public static readonly AlertTypeSymbol AddedAsMemberOfProject;
    public static readonly AlertTypeSymbol RemovedAsMemberOfProject;
    public static readonly AlertTypeSymbol NewProjectMember;
    public static readonly AlertTypeSymbol ProjectMemberRemoved;

}

public enum ProjectAlertMessage
{
    [Description("You have been added as members of [Target]")]
    YouHaveBeenAddedAsMemberOfTarget,

    [Description("You have been removed as members of [Target]")]
    YouHaveBeenRemovedAsMemberOfTarget,

    [Description("{0} have been added as members of [Target]")]
    _0HaveBeenAddedAsMemberOfTarget,

    [Description("{0} have been removed as members of [Target]")]
    _0HaveBeenRemovedAsMemberOfTarget,
}

public enum DomainState
{
    Active, 
    Archived,
}

public enum ProjectPhase
{
    Initiating, 
    Planning, 
    Executing, 
    Closing,
    Completed
}

public enum ProjectMessage
{
    Working,
    [Description("Members of {0} are imported from {1}")]
    MembersOf0AreImportedFrom1,
    UsersWithProtocolAccess,
    UsersWithProtocolAccessWrite,
    [Description("Controls access to ProMT modules.")]
    ControlsAccessToProMTModules,
    [Description("Are you sure you want to archive the project {0}?")]
    AreYouSureYouWantToArchiveTheProject0,
    InvolvedUsers,
    SelectHowToRemoveTheProjectMember,
    OnlyTakeEffectsIfUserRoleIsStandardUserWithBilling,
    [Description("The {0} won't be shown in your Boards list or for planning")]
    The0WontBeShownInYourBoardsListOrForPlanning,
    AdminUsers,
    [Description("Old ISO report (no report or older than 6 month")]
    OldISOReportOlderThan6Month,
    ActiveProjects,
    ExternalProjectMembersForMeetingProtocols,

    [Description("{0} does not exist as Project Member in the {1} project.")]
    _0DoesNotExistAsProjectMemberInThe1Project,

    [Description("{0} does not exist as External Project Member in the {1} project.")]
    _0DoesNotExistAsExternalProjectMemberInThe1Project,
    MyWork,
    ProjectProgressHistory,

    [Description("Project duration is from {0} to {1}")]
    ProjectDurationIsFrom0To1,

    [Description("Work logs (have order position)")]
    WorklogsWithOrderPosition,

    [Description("Work logs (without order position)")]
    WorklogsWithoutOrderPosition,

    MeetingProtocols,
    Stakeholders,
    SelectAll,
    UnSelectAll,

    OnlyActive,

    CurrentUserHasNotAnyAzureId,
    ThereIsNotAnyProjectStatusReportForThisProject,
    ThereIsNotAnyProjectStatusReportForThisProjectAndThisCustomer,
    CurrentUserEmailIsEmpty,

    ProjectSplitSuccesfullyExecuted,
    [Description("All the selected entities have been sucessfully migrated")]
    AllTheSelectedEntitiesHaveBeenSucesfullyMigrated,
    [Description("Do you want to open the target project ({0})?")]
    DoYouWantToOpenTheTargetProject0,
    Options,
    AccessControl,
    OnlyForMe,
    ReportTemplate,

    ProjectEncrypted,
    DataEncryptionPassword,
    PleaseEnterYourDataEncryptionPassword,
    IncorrectPassword,
    ThePasswordIsNotCorrectPleaseTryAgain,
    RemovePasswordAndLockAgain,
    UnlockEncryptedContent,
    DoYouWantToRemoveTheSavedPasswordAndLockContentsAgain,
    YouCanNotActivateEncryptionBecauseAlreadyHasUnEncryptedEntities,
    YouCanNotDisableEncryptionBecauseAlreadyHasEncryptedEntities,
    ChangeEncryptionPassword,
    PleaseEnterCurrentEncryptionPassword,
    CheckPassword,
    PasswordSuccessfullyChanged,
    AnErrorInChangePasswordProcessOccuredPleaseTryAgain,
    ProjectHasNotEncryptionPassword,
    ThisPasswordIsNoLongerValid,
    From,
    To,
    ThereIsNotAnyStakeholdersForThisProject,
    PleaseSelectTheEmailRecipientsFromStakeholdersList,
    Delete,
    ProjectStateShouldBeActive,
    Parents,
    Children,
    ShowChildren,
    ChildProjects,
    PD,
    DownloadChart,
    NeedsAProject,
    Members,
    Plans,
    [Description("Project {0} inside program")]
    Project0InsideProgram,
    Parent,
    [Description("No {0} assigned to you")]
    No0AssignedToYou,
    [Description("Select {0}")]
    Select0,
    [Description("Unable to migrate task '{0}' because was created from '{1}'")]
    UnableToMigrateTask0BecauseWAsCreatedFrom1,
    Systemrole,
    [Description("User {0} is not a member of this {1} yet. Please add him as a member.")]
    User0IsNotAMemberOfThis1YetPleaseAddHimAsAMember,
    IsNotAMember,
    [Description("{0} role")]
    _0Role,
    NeutralRole,
    NeutralElement,
    [Description("{0} is currently editable")]
    _0IsCurrentlyEditable,
    [Description("{0} is currently viewable only")]
    _0IsCurrentlyViewableOnly,

}

[InTypeScript(true), DescriptionOptions(DescriptionOptions.Members)]
public enum ProjectTab
{
    Initiation,
    Planning,
    Execution,
    Billing,
    Financials,
    Configuration,
}

[InTypeScript(true), DescriptionOptions(DescriptionOptions.Members)]
public enum RemoveProjectFromUser
{
    DeleteProjectMember,
    HideProjectForPlanningOnly,
}

[InTypeScript(true), DescriptionOptions(DescriptionOptions.Members)]
public enum ProgressType
{
    Ok,
    Warning,
    Danger,
}

public class UserProjectMixin : MixinEntity
{
    UserProjectMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string FirstName { get; set; }

    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string LastName { get; set; }

    [AutoExpressionField]
    public string LastNameFirstName => As.Expression(() => $"{LastName}, {FirstName}");

    [StringLengthValidator(Max = 50), TelephoneValidator, XmlStringValidator]
    public string? PhoneNumber { get; set; }

    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string? PersonnelNumber { get; set; }

    public Lite<UserEntity>? PrincipalForNotification { get; set; }

    public OrganizationalUnitEntity? OrganizationalUnit { get; set; }

    public PracticeEntity? Practice { get; set; }
}

[AutoInit]
public static class ProjectPermission
{
    public static PermissionSymbol CanCreateProject;
    public static PermissionSymbol CanCreateProgram;
    public static PermissionSymbol CanCreatePortfolio;
    public static PermissionSymbol AddNewUserToProjects;
}

[AutoInit]
public static class ProjectFileType
{
    public static readonly FileTypeSymbol ChartFile;
}

public interface IDomainEntity : IEntity
{
    [Unit("€")]
    public decimal AverageDailyRate { get; set; }

    public DomainState State { get; set; }

    public Lite<DashboardEntity>? DefaultDashboard { get; set; }
}

public enum ProjectClassificationType
{
    Small,
    Medium,
    Large
}

public interface ICreateTaskEntity : IEntity
{

}
