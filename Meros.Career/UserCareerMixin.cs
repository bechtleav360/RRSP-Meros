
using DocumentFormat.OpenXml.Spreadsheet;
using Signum.Authorization;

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
    public Lite<CareerPathEntity>? CareerPath { get; set; }
    public Lite<PracticeEntity>? Practice { get; set; }

    //Encrypred with 
    [StringLengthValidator(Max = 500)]
    public string? EncryptedUserKey { get; set; }

    [StringLengthValidator(Max = 500)]
    public string? EncryptedApplicationName { get; set; }

    [StringLengthValidator(Max = 500)]
    public string? EncryptedSalaryLevel { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(EncryptedApplicationName))
            return (pi, EncryptedApplicationName).IsSetOnlyWhen(EncryptedUserKey != null);

        if (pi.Name == nameof(EncryptedSalaryLevel) && EncryptedSalaryLevel.HasText() && EncryptedUserKey.IsNullOrEmpty())
            return ValidationMessage._0ShouldBeNull.NiceToString(pi.NiceName());

        return base.PropertyValidation(pi);
    }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RoleAssignmentEntity : Entity
{
    public DateTime CreationDate { get; private set; } = Clock.Now;
    
    public Lite<UserEntity> User { get; set; }

    public Lite<RoleDefinitionEntity> Role { get; set; }

    [ImplementedBy(typeof(PracticeEntity), typeof(OrganizationalUnitEntity))]
    public Lite<Entity>? Scope { get; set; }

    public RoleAssignmentStatus Status { get; set; }

    public DateOnly? FromDate { get; set; }
    public DateOnly? ToDate { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? LetterOfApplication { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} {Role} {Status}");

    static StateValidator<RoleAssignmentEntity, RoleAssignmentStatus> stateValidator = new StateValidator<RoleAssignmentEntity, RoleAssignmentStatus>
        (a => a.Status,              a => a.FromDate, a => a.ToDate)
    {
        { RoleAssignmentStatus.Interested, false,        false},
        { RoleAssignmentStatus.Assigned,   true,         null},
        { RoleAssignmentStatus.Rejected,   null,         null},
        { RoleAssignmentStatus.Finished,   true,         true},
    };

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(Scope) && Role != null)
        {
            var scope = Role.InDB(a => a.Scope);

            switch (scope)
            {
                case RoleDefinitionScope.AVS:
                    if (Scope != null)
                        return ValidationMessage._0ShouldBeNull.NiceToString(pi.NiceName());
                    break;
                case RoleDefinitionScope.OrganizationalUnit:
                    if (Scope is not Lite<OrganizationalUnitEntity>)
                        return ValidationMessage._0ShouldBeOfType1.NiceToString(pi.NiceName(), typeof(OrganizationalUnitEntity).NiceName());
                    break;
                case RoleDefinitionScope.Practice:
                    if (Scope is not Lite<PracticeEntity>)
                        return ValidationMessage._0ShouldBeOfType1.NiceToString(pi.NiceName(), typeof(PracticeEntity).NiceName());
                    break;
                default:
                    break;
            }



        }

        return stateValidator.Validate(this, pi) ?? base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class RoleAssignmentOperation
{
    public static readonly ExecuteSymbol<RoleAssignmentEntity> Save;
    public static readonly DeleteSymbol<RoleAssignmentEntity> Delete;
}

public enum RoleAssignmentStatus
{
    Interested,
    Assigned,
    Rejected,
    Finished,
}

public enum UserCareerMessage
{
    ThisKeyIsNotValid,
    PleaseIntroduceGlobalKey,
    GenerateNewUserKey,
    GlobalKey,
    PleaseIntroduceYourUserKey,
    UserKey,
    EncryptedWithGlobalKey,
    [Description("Introduce {0} to change it")]
    Introduce0ToChangeIt,
    [Description("Introduce {0} to see it")]
    Introduce0ToSeeIt,
    EncryptedWithUserKey,
    ChangeGlobalKey,
    NewUserKey,
    [Description("This is the new user key for {0}:")]
    ThisIsTheNewUserKeyFor0,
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
public static class UserCareerPermission
{
    public static PermissionSymbol ShowGlobalKey;
    public static PermissionSymbol ShowAlwaysSkillLevelFromTalent;
    public static PermissionSymbol ShowAlwaysSkillLevelFromPrincipal;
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

