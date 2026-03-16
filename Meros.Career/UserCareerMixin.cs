
using DocumentFormat.OpenXml.Spreadsheet;
using Signum.Authorization;
using Signum.Mailing;

namespace Meros.Career;


public class UserCareerMixin : MixinEntity
{
    UserCareerMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [StringLengthValidator(Max = 100)]
    public string FirstName { get; set; }

    [StringLengthValidator(Max = 100)]
    public string LastName { get; set; }

    public Lite<OrganizationalUnitEntity>? OrganizationalUnit { get; set; }
    public Lite<PracticeEntity>? Practice { get; set; }
    public Lite<ContractEntity>? Contract { get; set; }


    [PreserveOrder, NoRepeatValidator]
    public MList<CareerPathEmbedded> CareerPaths { get; set; } = new MList<CareerPathEmbedded>();

    public DateOnly? EntryDate { get; set; }

    public CandidateFor? CandidateFor { get; set; }

    public SkillEvaluationStatus SkillEvaluationStatus { get; set; }

    public bool ReceiverFromRolesInterest { get; set; }
}

public class CareerPathEmbedded : EmbeddedEntity
{
    public Lite<CareerPathEntity> CareerPath { get; set; }
    public Lite<CareerSkillGroupEntity>? SkillGroup { get; set; }
    public int? Step { get; set; }
}

public enum CandidateFor
{
    No,
    MicroRoles,
    MicroAndMacroRoles,
}

public enum UserCareerMessage
{
    ThisKeyIsNotValid,
    PleaseIntroduceGlobalKey,
    GlobalKey,
    UserKey,
    EncryptedWithGlobalKey,
    [Description("Introduce {0} to change it")]
    Introduce0ToChangeIt,
    [Description("Introduce {0} to see it")]
    Introduce0ToSeeIt,
    ChangeGlobalKey,
    [Description("Send email")]
    SendEmail,
}

public enum RoleAssignmentMessage
{
    [Description("Assigned to {0}")]
    AssignedTo0,
    [Description("I'm interested!")]
    IAmInterested,
    [Description("Pending confirmation")]
    PendingConfirmation
}

[AutoInit]
public static class UserCareerOperation
{
    public static ExecuteSymbol<UserEntity> ChangeKey;
}

[AutoInit]
public static class UserCareerPermission
{
    public static PermissionSymbol ShowGlobalKey;
}

public class ChangeGlobalKeyModel : ModelEntity
{
    [StringLengthValidator(Max = 100), Format(FormatAttribute.Password)]
    public string? OldGlobalKey { get; set; }

    [StringLengthValidator(Max = 100), Format(FormatAttribute.Password)]
    public string NewGlobalKey { get; set; }

    [StringLengthValidator(Max = 100), Format(FormatAttribute.Password)]
    public string NewGlobalKey2 { get; set; }
}

public enum SkillEvaluationStatus
{
    Idle,
    UserEvaluation,
    PrincipalEvaluation,
    Alignment,
}

[AutoInit]
public static class UserSkillEvaluationOperation
{
    public static ExecuteSymbol<UserEntity> StartUserEvaluation;
    public static ExecuteSymbol<UserEntity> FinishUserEvaluation;
    public static ExecuteSymbol<UserEntity> FinishPrincipalEvaluation;
    public static ExecuteSymbol<UserEntity> FinishEvaluationAlignment;
    public static ExecuteSymbol<UserEntity> RestartEvaluation;
}

public class UserEvaluationStartedEmailModel : EmailModel<UserEntity>
{
    public string? Remarks { get; set; }

    public UserEvaluationStartedEmailModel(UserEntity entity) : base(entity)
    {
    }
}

public class UserEvaluationCompletedEmailModel : EmailModel<UserEntity>
{
    public string? Remarks { get; set; }

    public UserEvaluationCompletedEmailModel(UserEntity entity) : base(entity)
    {
    }
}

[EntityKind(EntityKind.String, EntityData.Master)]
public class ContractEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ContractOperation
{
    public static readonly ExecuteSymbol<ContractEntity> Save;
    public static readonly DeleteSymbol<ContractEntity> Delete;
}
