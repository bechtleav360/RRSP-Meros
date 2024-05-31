namespace Meros.Career;


public class UserCareerMixin : MixinEntity
{
    UserCareerMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<PositionEntity>? Position { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RoleAssignmentEmbedded> RoleAssigmnents { get; set; } = new MList<RoleAssignmentEmbedded>();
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

