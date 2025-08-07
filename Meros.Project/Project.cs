using Meros.Project.Orders;
using Microsoft.SqlServer.Types;
using Microsoft.VisualStudio.TestPlatform.TestHost;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Files;
using Signum.Security;
using System.Security.Authentication;

namespace Meros.Project;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class ProjectEntity : Entity, IProject
{
    [UniqueIndex]
    [StringLengthValidator(Min = 3, Max = 100)]
    public string Name { get; set; }

    public ProjectType Type { get; set; }
    
    public ProjectClassificationType? ClassificationType { get; set; }

    public Lite<ProjectEntity>? Parent { get; set; }

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    public Lite<UserEntity>? Manager { get; set; }

    [StringLengthValidator(Min = 3, MultiLine = true)]
    public string? Description { get; set; }

    public ProjectState State { get; set; }

    public ProjectPhase? Phase { get; set; }

    public DateOnly? PlannedStartDate { get; set; }

    public DateOnly? PlannedEndDate { get; set; }

    [Unit("€")]
    public decimal AverageDailyRate { get; set; }

    public bool EnableEncryption { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? EncryptedSecret { get; set; }
    
    public bool IsInternal { get; set; }

    [DefaultFileType(nameof(ProjectFileType.ChartFile), nameof(ProjectFileType))]
    public FilePathEmbedded? OrganizationChart { get; set; }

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
            return (pi, Phase).IsSetOnlyWhen(State == ProjectState.Active);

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


public interface IProjectMember : IEntity
{
    Lite<CompanyEntity>? Company { get; }
    string? Abbreviation { get; }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectMemberEntity : Entity, IProjectMember
{
    public Lite<ProjectEntity> Project { get; set; }

    public Lite<UserEntity> User { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Abbreviation { get; set; }

    public Lite<CompanyEntity>? Company { get; set; }

    public Lite<ProjectPositionEntity>? Position { get; set; }

    public ProtocolAccess ProtocolAccess { get; set; }

    public bool HasBillingAccess { get; set; }
    
    public bool OnlySamePractice { get; set; }

    public ProjectAccessType ProjectAccess { get; set; }

    public bool OnlyForAccess { get; set; }
    
    public bool HideInMyProject { get; set; }

    public bool Deleted { get; set; }

    [Description("Don't delete on Sync")]
    public bool DontDeleteOnSync { get; set; }

    public static bool IsTimeApprover 
    {
        get
        {
            return ((bool?)UserHolder.Current?.GetClaim("IsTimeApprover")).GetValueOrDefault();
        }
    }

    protected override bool IsPropertyReadonly(PropertyInfo pi)
    {
        if (pi.Name == nameof(Project) || pi.Name == nameof(User))
            return !this.IsNew;

        return base.IsPropertyReadonly(pi);
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User}");
}

public enum ProtocolAccess
{
    Read,
    Write,
    None,
}

public enum ProjectAccessType
{
    Read,
    Write,
    Admin,
}


[AutoInit]
public static class ProjectMemberOperation
{
    public static readonly ConstructSymbol<ProjectMemberEntity>.From<ProjectMemberEntity> CopyToAnotherProject;
    public static readonly ExecuteSymbol<ProjectMemberEntity> Save;
    public static readonly DeleteSymbol<ProjectMemberEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class ExternalProjectMemberEntity : Entity, IProjectMember
{
    [ImplementedBy(typeof(ProjectEntity))]
    public Lite<Entity> Project { get; set; }

    [StringLengthValidator(Max = 100)]
    public string FirstName { get; set; }

    [StringLengthValidator(Max = 100)]
    public string LastName { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Abbreviation { get; set; }

    [StringLengthValidator(Max = 100), EMailValidatorAttribute]
    public string? Email { get; set; }

    public Lite<CompanyEntity> Company { get; set; }

    public Lite<ProjectPositionEntity> Position { get; set; }

    public bool ImplicitlyAddedAsParticipant { get; set; }

    public bool Deleted { get; set; }

    protected override bool IsPropertyReadonly(PropertyInfo pi)
    {
        if (pi.Name == nameof(Project))
            return !this.IsNew;

        return base.IsPropertyReadonly(pi);
    }

    [AutoExpressionField]
    public bool SimilarTo(ExternalProjectMemberEntity entity) => As.Expression(() => entity.FirstName == FirstName && entity.LastName == LastName);

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{FirstName} {LastName}");
}

[AutoInit]
public static class ExternalProjectMemberOperation
{
    public static readonly ConstructSymbol<ExternalProjectMemberEntity>.From<ExternalProjectMemberEntity> CopyToAnotherProject;
    public static readonly ExecuteSymbol<ExternalProjectMemberEntity> Save;
    public static readonly DeleteSymbol<ExternalProjectMemberEntity> Delete;
}

[EntityKind(EntityKind.String, EntityData.Master)]
public class ProjectPositionEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProjectPositionOperation
{
    public static readonly ExecuteSymbol<ProjectPositionEntity> Save;
    public static readonly DeleteSymbol<ProjectPositionEntity> Delete;
}

public class MissingMembersModel : ModelEntity
{
    public MList<Lite<ProjectMemberEntity>> Members { get; set; } = new MList<Lite<ProjectMemberEntity>>();

    public MList<Lite<ExternalProjectMemberEntity>> ExternalMembers { get; set; } = new MList<Lite<ExternalProjectMemberEntity>>();
}

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class CompanyEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class CompanyOperation
{
    public static readonly ExecuteSymbol<CompanyEntity> Save;
    public static readonly DeleteSymbol<CompanyEntity> Delete;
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

public enum ProjectState
{
    Active, 
    Archived,
}

public enum ProjectPhase
{
    Initiating, 
    Planing, 
    Executing, 
    Closing,
}

public enum ProjectMessage
{
    Working,
    Billing,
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
    [Description("The project won't be shown in your Boards list or for planning")]
    TheProjectWontBeShownInYourBoardsListOrForPlanning,
    BillingUsers,
    AdminUsers,
    [Description("Old ISO report (no report or older than 6 month")]
    OldISOReportOlderThan6Month,
    ActiveProjects,
    ExternalProjectMembersForMeetingProtocols,
    
    [Description("{0} does not exist as Project Member in the {1} project.")]
    _0DoesNotExistAsProjectMemberInThe1Project,
    
    [Description("{0} does not exist as External Project Member in the {1} project.")]
    _0DoesNotExistAsExternalProjectMemberInThe1Project,
    MyProjects,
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
    [Description("All the selected entities habe been sucessfully migrated")]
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
    Initiation,
    Planning,
    Execution,
    Configuration,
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
    Project0InsideProgram
}

[InTypeScript(true), DescriptionOptions(DescriptionOptions.Members)]
public enum ProjectTab
{
    Initiation,
    Planning,
    Execution,
    Billing,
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

    [StringLengthValidator(Max = 100)]
    public string FirstName { get; set; }

    [StringLengthValidator(Max = 100)]
    public string LastName { get; set; }

    [AutoExpressionField]
    public string LastNameFirstName => As.Expression(() => $"{LastName}, {FirstName}");

    [StringLengthValidator(Max = 50), TelephoneValidator]
    public string? PhoneNumber { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? PersonnelNumber { get; set; }

    public Lite<UserEntity>? PrincipalForNotification { get; set; }

    public OrganizationalUnitEntity? OrganizationalUnit { get; set; }

    public PracticeEntity? Practice { get; set; }
}

public class ProjectEmailRecipientEmbedded : EmbeddedEntity
{
    public string Name { get; set; }

    public string Email { get; set; }

    public bool Selected { get; set; }

    [ImplementedBy(typeof(ProjectMemberEntity), typeof(ExternalProjectMemberEntity))]
    public Lite<Entity> Source { get; set; }
}

public class StakeholderEmailRecipientsModel : ModelEntity
{
    public Lite<ProjectEntity> Project { get; set; }
    
    public Lite<OrderProjectEntity>? OrderProject { get; set; }

    public MList<ProjectEmailRecipientEmbedded> Stakeholders { get; set; } = new MList<ProjectEmailRecipientEmbedded>();

    public string AccessToken { get; set; }
}

[AutoInit]
public static class ProjectPermission
{
    public static PermissionSymbol CanCreateProject;
    public static PermissionSymbol AddNewUserToProjects;
}

[AutoInit]
public static class ProjectFileType
{
    public static readonly FileTypeSymbol ChartFile;
}

public interface IProject : IEntity
{
    [Unit("€")]
    public decimal AverageDailyRate { get; set; }
}

public enum ProjectType
{
    StandaloneProject,
    Program,
    ProjectInsideProgram
}

public class ProjectLiteModel : ModelEntity
{
    public string Name { get; set; }

    public ProjectType Type { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}
public enum ProjectClassificationType
{
    Small,
    Medium,
    Large
}
