using DocumentFormat.OpenXml.Wordprocessing;
using Meros.Project;
using Signum.Authorization;

namespace Meros.Planning;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RASCIMatrixTemplateEntity : Entity
{    
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectRoleEntity> Roles { get; set; } = [];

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
    public ProjectRoleEntity Role { get; set; }

    [StringLengthValidator(Max = 5)]
    public string RASCI { get; set; }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectRASCIMatrixEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Project { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectRoleEntity> Roles { get; set; } = [];

    [Ignore, QueryableProperty, BindParent]
    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectRASCIMatrixTaskEntity> Tasks { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProjectRASCIMatrixOperation
{
    public static readonly ConstructSymbol<ProjectRASCIMatrixEntity>.From<RASCIMatrixTemplateEntity> CreateFromTemplate;
    public static readonly ExecuteSymbol<ProjectRASCIMatrixEntity> Save;
    public static readonly DeleteSymbol<ProjectRASCIMatrixEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectRASCIMatrixTaskEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]
    public Lite<ProjectRASCIMatrixEntity>? Parent { get; set; }

    public int Order { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Task { get; set; }

    [StringLengthValidator(Max = 400, MultiLine = true)]
    public string? Description { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RASCIMatrixTaskRoleEmbedded> Roles { get; set; } = [];
}

[AutoInit]
public static class ProjectRASCIMatrixTaskOperation
{
    public static readonly ExecuteSymbol<ProjectRASCIMatrixTaskEntity> Save;
    public static readonly DeleteSymbol<ProjectRASCIMatrixTaskEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectRoleEntity : Entity
{
    public Lite<ProjectEntity>? Project { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectRoleAssignedToEmbedded> AssignedTo { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public class ProjectRoleAssignedToEmbedded : EmbeddedEntity
{
    [ImplementedBy(typeof(UserEntity), typeof(ExternalProjectMemberEntity))]
    public Lite<Entity> User { get; set; }
}

[AutoInit]
public static class ProjectRoleOperation
{
    public static readonly ExecuteSymbol<ProjectRoleEntity> Save;
    public static readonly DeleteSymbol<ProjectRoleEntity> Delete;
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

