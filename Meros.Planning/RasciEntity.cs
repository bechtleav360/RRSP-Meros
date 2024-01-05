using Meros.Project;

namespace Meros.Planning;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectRASCIMatrixEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity>? Project { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectPositionEntity> Roles { get; set; } = [];

    [Ignore, QueryableProperty, BindParent]
    [PreserveOrder, NoRepeatValidator]
    public MList<RasciTaskEntity> Tasks { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Project == null ? RasciMessage.RASCITemplate.NiceToString() : Project.ToString()!);
}

[AutoInit]
public static class ProjectRASCIMatrixOperation
{
    public static readonly ConstructSymbol<ProjectRASCIMatrixEntity>.From<ProjectRASCIMatrixEntity> Clone;
    public static readonly ExecuteSymbol<ProjectRASCIMatrixEntity> Save;
    public static readonly DeleteSymbol<ProjectRASCIMatrixEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RasciTaskEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]
    public Lite<ProjectRASCIMatrixEntity>? Parent { get; set; }

    public int Order { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Task { get; set; }

    [StringLengthValidator(Max = 400, MultiLine = true)]
    public string? Description { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<TaskRoleEmbedded> Roles { get; set; } = [];
}

[AutoInit]
public static class RasciTaskOperation
{
    public static readonly ExecuteSymbol<RasciTaskEntity> Save;
    public static readonly DeleteSymbol<RasciTaskEntity> Delete;
}

public class TaskRoleEmbedded : EmbeddedEntity
{
    public ProjectPositionEntity Role { get; set; }

    [StringLengthValidator(Max = 5)]
    public string RASCI { get; set; }
}

public enum RasciMessage
{
    RASCITemplate,
    ConfigRoles,
    PleaseSelectRequiredRoles
}

