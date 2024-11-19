namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class RoleDefinitionEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public RoleDefinitionType Type { get; set; }

    public RoleDefinitionScope Scope { get; set; }

    [Unit("hours/year")]
    public int? MaxHours { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? AssignmentDuration { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Tasks { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Requirements { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Type} {Name}");
}

[AutoInit]
public static class RoleDefinitionOperation
{
    public static readonly ExecuteSymbol<RoleDefinitionEntity> Save;
    public static readonly DeleteSymbol<RoleDefinitionEntity> Delete;
}

public enum RoleDefinitionType
{
    MicroRole,
    MacroRole,
}

public enum RoleDefinitionMessage
{
    MicroRoles,
    MacroRoles,
    CurrentPosition,
    [Description("Level {0}")]
    Level0,
    [Description("Level ≥ {0}")]
    LevelGTOE0,
    NotSet,
}

public enum RoleDefinitionScope
{
    AVS,
    OrganizationalUnit,
    Practice
}
