using Meros.Project;
using Signum.Authorization;

namespace Meros.PlanningProject.RASCI;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RASCIMatrixTemplateEntity : Entity
{    
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RASCIRoleEntity> Roles { get; set; } = [];

    [Ignore, QueryableProperty, BindParent]
    [PreserveOrder, NoRepeatValidator]
    public MList<RASCIMatrixTemplateTaskEntity> Tasks { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class RASCIMatrixTemplateOperation
{
    public static readonly ConstructSymbol<RASCIMatrixTemplateEntity>.From<RASCIMatrixTemplateEntity> Clone;
    public static readonly ExecuteSymbol<RASCIMatrixTemplateEntity> Save;
    public static readonly DeleteSymbol<RASCIMatrixTemplateEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RASCIMatrixTemplateTaskEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]
    public Lite<RASCIMatrixTemplateEntity>? Parent { get; set; }

    public int Order { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Task { get; set; }

    [StringLengthValidator(Max = 400, MultiLine = true)]
    public string? Description { get; set; }
    
    public bool IsHeader { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RASCIMatrixTaskRoleEmbedded> Roles { get; set; } = [];
}

[AutoInit]
public static class RASCIMatrixTemplateTaskOperation
{
    public static readonly ExecuteSymbol<RASCIMatrixTemplateTaskEntity> Save;
    public static readonly DeleteSymbol<RASCIMatrixTemplateTaskEntity> Delete;
}

public class RASCIMatrixTaskRoleEmbedded : EmbeddedEntity
{
    public RASCIRoleEntity Role { get; set; }

    [StringLengthValidator(Max = 5)]
    public string RASCI { get; set; }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RASCIMatrixEntity : Entity
{
    [UniqueIndex]
    [ImplementedBy(typeof(ProjectEntity), typeof(ProgramEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RASCIRoleEntity> Roles { get; set; } = [];

    [Ignore, QueryableProperty, BindParent]
    [PreserveOrder, NoRepeatValidator]
    public MList<RASCIMatrixTaskEntity> Tasks { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class RASCIMatrixOperation
{
    public static readonly ConstructSymbol<RASCIMatrixEntity>.From<RASCIMatrixTemplateEntity> CreateFromTemplate;
    public static readonly ExecuteSymbol<RASCIMatrixEntity> Save;
    public static readonly DeleteSymbol<RASCIMatrixEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RASCIMatrixTaskEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]
    public Lite<RASCIMatrixEntity>? Parent { get; set; }

    public int Order { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Task { get; set; }

    [StringLengthValidator(Max = 400, MultiLine = true)]
    public string? Description { get; set; }

    public bool IsHeader { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RASCIMatrixTaskRoleEmbedded> Roles { get; set; } = [];
}

[AutoInit]
public static class RASCIMatrixTaskOperation
{
    public static readonly ExecuteSymbol<RASCIMatrixTaskEntity> Save;
    public static readonly DeleteSymbol<RASCIMatrixTaskEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RASCIRoleEntity : Entity
{
    [ImplementedBy(typeof(ProjectEntity), typeof(ProgramEntity))]
    public Lite<IDomainEntity>? Domain { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    [ImplementedBy(typeof(UserEntity), typeof(ExternalMemberEntity))]
    public MList<Entity> AssignedTo { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class RASCIRoleOperation
{
    public static readonly ExecuteSymbol<RASCIRoleEntity> Save;
    public static readonly DeleteSymbol<RASCIRoleEntity> Delete;
}

public enum RasciMessage
{
    RASCITemplate,
    ConfigRoles,
    PleaseSelectRequiredRoles,
    Filters,
    ApplyFilter
}

public class RasciFilterModel : ModelEntity
{
    public string? Task { get; set; }

    public string? Role { get; set; }
}
