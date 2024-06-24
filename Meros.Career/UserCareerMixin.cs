
namespace Meros.Career;


public class UserCareerMixin : MixinEntity
{
    UserCareerMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<OrganizationalUnitEntity>? OrganizationalUnit { get; set; }
    public Lite<CarrerPathEntity>? CarrerPath { get; set; }
    public Lite<PracticeEntity>? Practice { get; set; }

    //Encrypred with 
    [StringLengthValidator(Max = 500)]
    public string? EncryptedUserKey { get; set; }

    [StringLengthValidator(Max = 500)]
    public string? EncryptedPosition { get; set; }


    [PreserveOrder, NoRepeatValidator]
    public MList<RoleAssignmentEmbedded> RoleAssigmnents { get; set; } = new MList<RoleAssignmentEmbedded>();

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(EncryptedPosition))
        {
            return (pi, EncryptedPosition).IsSetOnlyWhen(EncryptedUserKey != null);
        }

        return base.PropertyValidation(pi);
    }
}

public class RoleAssignmentEmbedded : EmbeddedEntity
{
    public Lite<RoleDefinitionEntity> Role { get; set; }

    public RoleAssignmentStatus Status { get; set; }
}

public enum RoleAssignmentStatus
{
    Interested,
    Assigned,
}

