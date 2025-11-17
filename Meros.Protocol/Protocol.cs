using Meros.Project;
using Meros.Project.Customers;
using Meros.Project.Orders;
using Signum.Authorization.Rules;
using Signum.Files;

namespace Meros.Protocol;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class MeetingProtocolEntity : Entity
{
    public Lite<MeetingProtocolEntity>?  Previous { get; set; }

    public DateTime CreationDate { get; private set; } = Clock.Now;

    [ImplementedBy(typeof(ProjectEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    public Lite<CustomerEntity>? Customer { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Title { get; set; }

    public MeetingTypeEntity MeetingType { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0), NotNullValidator(DisabledInModelBinder = true)]
    public int? Index { get; set; }

    public DateOnly Date { get; set; } = Clock.Today;

    [NotNullValidator, TimePrecisionValidator(DateTimePrecision.Minutes)]
    public TimeOnly? StartTime { get; set; }

    [NotNullValidator, TimePrecisionValidator(DateTimePrecision.Minutes)]
    public TimeOnly? EndTime { get; set; }

    [StringLengthValidator(Max = 10)]
    public string Version { get; set; } = "1.0";

    [PreserveOrder, NoRepeatValidator]
    [DefaultFileType(nameof(MeetingProtocolFileType.Attachment), nameof(MeetingProtocolFileType))]
    public MList<FilePathEmbedded> Attachments { get; set; } = new MList<FilePathEmbedded>();

    [PreserveOrder, NoRepeatValidator, BindParent]
    public MList<ParticipantEmbedded> Participants { get; set; } = new MList<ParticipantEmbedded>();

    [PreserveOrder, NoRepeatValidator, BindParent]
    public MList<AgendaPointEmbedded> Agenda { get; set; } = new MList<AgendaPointEmbedded>();

    [DefaultFileType(nameof(MeetingProtocolFileType.ReportFile), nameof(MeetingProtocolFileType))]
    public FilePathEmbedded? GeneratedFile { get; set; }

    public int? ConfluenceId { get; set; }

    public bool IsConfidential { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() =>$"{MeetingType.Name} {Date}{(Title.HasText() ? ":" + Title : null)}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {

        if (pi.Name == nameof(Agenda))
            return NoRepeatValidatorAttribute.ByKey(Agenda, a => a.Index);

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class MeetingProtocolOperation
{
    public static readonly ConstructSymbol<MeetingProtocolEntity>.From<IDomainEntity> CreateMeetingProtocolFromProject;
    public static readonly ConstructSymbol<MeetingProtocolEntity>.From<MeetingProtocolEntity> CreateNextFromMeetingProtocol;
    public static readonly ExecuteSymbol<MeetingProtocolEntity> MigrateToAnotherProject;
    public static readonly ExecuteSymbol<MeetingProtocolEntity> Save;
    public static readonly ExecuteSymbol<MeetingProtocolEntity> Generate;
    public static readonly ExecuteSymbol<MeetingProtocolEntity> SendToConfluence;
    public static readonly ExecuteSymbol<MeetingProtocolEntity> SendEmail;
    public static readonly ExecuteSymbol<MeetingProtocolEntity> FixIndexes;
    public static readonly ExecuteSymbol<MeetingProtocolEntity> ImportFromExcel;
    public static readonly DeleteSymbol<MeetingProtocolEntity> Delete;
}

public class AgendaPointEmbedded : EmbeddedEntity
{
    static AgendaPointEmbedded()
    {
        Validator.PropertyValidator((AgendaPointEmbedded mp) => mp.Description)
            .IsApplicableValidator<NotNullValidatorAttribute>(ap => Corruption.Strict);
    }

    public int Index { get; set; }

    [StringLengthValidator(MultiLine = true), ForceNullable]
    public string Description { get; set; }

    //Just to disable the index temporally
    [HiddenProperty]
    public bool Updating { get; set; }
}

[AutoInit]
public static class MeetingProtocolFileType
{
    public static readonly FileTypeSymbol ReportFile;
    public static readonly FileTypeSymbol Attachment;
}

public class ParticipantEmbedded : EmbeddedEntity
{
    //static ParticipantEmbedded ()
    //{
    //    Validator.PropertyValidator((ParticipantEmbedded p) => p.Member)
    //        .IsApplicableValidator<NotNullValidatorAttribute>(p => Corruption.Strict);

    //    Validator.PropertyValidator((ParticipantEmbedded p) => p.Position)
    //        .IsApplicableValidator<NotNullValidatorAttribute>(p => Corruption.Strict);

    //    Validator.PropertyValidator((ParticipantEmbedded p) => p.State)
    //        .IsApplicableValidator<NotNullValidatorAttribute>(p => Corruption.Strict);
    //}

    [ImplementedBy(typeof(MemberEntity), typeof(ExternalMemberEntity))]
    [ForceNullable]
    public IDomainMember Member { get; set; }

    [ForceNullable]
    public Lite<ProjectPositionEntity> Position { get; set; }

    [NotNullValidator]
    public ParticupantState? State { get; set; }
}

public enum ParticupantState
{
    Present,
    Notified,
}

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class ProjectCompanyEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<ProjectEntity> Project { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProjectCompanyOperation
{
    public static readonly ExecuteSymbol<ProjectCompanyEntity> Save;
    public static readonly DeleteSymbol<ProjectCompanyEntity> Delete;
}

public class ProtocolExcelImportModel : ModelEntity
{
    public FileEmbedded File { get; set; }

    public Lite<ProjectEntity> Project { get; set; }

    public MeetingTypeEntity Type { get; set; }
}

public enum ProtocolMessage
{
    ShowOnlyActive,
    ProtocolDetails,
    Following,
    AgendaDescription,
    From,
    To,
    ExpandAgenda,
    [Description("Do you want to include the following agenda item too:")]
    DoYouWantToIncludeTheAgendaItemToo,
    FixIndexes,
    AutoSortByAgendaIndex,
    IsWatched,
    IsAlreadyBeingWatched, 
    IsNotBeingWatched,
    ReportTemplate,
    ThereIsNotAnyReportTemplateForProtocol,
    ProtocolPointWithFollowers,
    [Description("The Protocol Point can not be removed because it has followers:")]
    TheProtocolPointCanNotBeRemovedBecauseItHasFollowers,
    ProjectConfluenceSettingIsNotConfigured,
    MigrateRelatedProtocol,
    MissedProjectMembers,
    [Description("There are some missed project members, do you want to add them to destination project?")]
    ThereAreSomeMissedProjectMembersDoYouWantToAddThemToDestinationProject,
    AddMembers,
    ImportFromOutlookEvent,
    PleaseFirstGenerateTheReportFile,
    ProjectEmailTemplateIsNotConfigured,
    MeetingProtocolEmailRecipients,
    PleaseSelectTheEmailRecipientsFromParticipantsAndStakeholdersLists,
    SendEmails,
    Participants,
    Stakeholders,
    ThereIsNotAnyParticipantsOrStakeholdersForThisProtocol,
    CurrentUserEmailIsEmpty,
    Date,
    Title,
    YouCanNotMigrateFromEncryptedProtocol,
    YouCanNotMigrateToEncryptedProject,
    YouCanNotGenerateFileForEncryptedProtocol,
    ResponsibleName,
    AllParticipants,
    [Description("The {0} is not defined as internal or external project member.")]
    The0IsNotDefinedAsInternalOrExternalProjectMember,
    Import,
    DownloadTemplate,
    ExcelTemplateIsNotDefined,
    ProtocolPointRisk,
    [Description("Autosaved successfully {0}")]
    AutosavedSuccessfully0,
    [Description("Autosaved with errors {0}. Please Save manually to discover errors.")]
    AutosavedWithErrors0PleaseSaveManuallyToDiscoverErrors,
    [Description("Error when Autosaving {0}. Please Save manually.")]
    ErrorWhenAutosaving0PleaseSaveManually,
    [Description("last time")]
    LastTime,
    [Description("at {0}")]
    At0,
    ThisMeetingProtocolWasAutoSavedWithErrorsPleaseSaveTheEntityAndFixTheErrosIfAny,
    OpenLink,

    MeetingProtocolTemplateNotFound,
    ProtocolPointIsOnlyVisibleForCreatorAndResponsible,
    EmailText,
    EditEmailText,
    AllActiveProtocolPointsHaveFollowing,
    [Description("The meeting protocol {0}, is following this meeting protocol.")]
    TheMeetingProtocol0IsFollowingThisMeetingProtocol,
    [Description("Do you want to create a follow up meeting protocol?")]
    DoYouWantToCreateAFollowUpMeetingProtocol,
    ThereIsAMeetingProtocolWithThisTypeAndCustomer,
    UsersWithProtocolAccess,
    UsersWithProtocolAccessWrite,
    OpenProtocolPoints,
    Milestone
}

[EntityKind(EntityKind.String, EntityData.Master)]
public class MeetingTypeEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public bool ForProtocolPoint { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name}");
}

[AutoInit]
public static class ProtocolTypeOperation
{
    public static readonly ExecuteSymbol<MeetingTypeEntity> Save;
    public static readonly DeleteSymbol<MeetingTypeEntity> Delete;
}

public class ProtocolEmailRecipientsModel : ModelEntity
{
    public Lite<MeetingProtocolEntity> Protocol { get; set; }

    public MeetingProtocolEmailTemplateType EmailTemplateType { get; set; }

    public MList<ProjectEmailRecipientEmbedded> Participants { get; set; } = new MList<ProjectEmailRecipientEmbedded>();
    
    public MList<ProjectEmailRecipientEmbedded> Stakeholders { get; set; } = new MList<ProjectEmailRecipientEmbedded>();

    public string AccessToken { get; set; }

    [StringLengthValidator(Max = int.MaxValue, MultiLine =true)]
    public string? Text{ get; set; }
}

public enum MeetingProtocolEmailTemplateType
{
    Internal,
    External
}


[AutoInit]
public static class AccessTokenProtocol
{
    public static readonly AccessTokenTypeSymbol Confluence;
}

public class ProtocolModel : ModelEntity
{
    [PreserveOrder, NoRepeatValidator]
    public MList<ProtocolPointEntity> ProtocolPoints { get; set; } = [];
}


public class DomainRoleProtocolMixin : MixinEntity
{
    DomainRoleProtocolMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }
    
    public AccessLevel Protocol { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        var dr = (DomainRoleEntity)MainEntity;

        if (pi.Name == nameof(Protocol) && Protocol != AccessLevel.None)
            return dr.CompatibleWith(pi, (MeetingProtocolEntity mp) => mp.Domain);

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class ProjectProtocolOperation
{
    public static readonly ExecuteSymbol<ProjectEntity> ChangeEncryptionPassword;
}


public class ProjectSecretKeyModel : ModelEntity
{
    [StringLengthValidator(Max = 100)]
    public string OldKey { get; set; }

    [StringLengthValidator(Max = 100)]
    public string NewKey { get; set; }
}

[AutoInit]
public static class ProtocolCondition
{
    public static TypeConditionSymbol Confidential;
    public static TypeConditionSymbol Private;
}
