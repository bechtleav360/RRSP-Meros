namespace Meros.Career;

[EntityKind(EntityKind.String, EntityData.Master)]
public class RoleDefinitionEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public RoleDefinitionType Type { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Description { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RoleTaskEmbedded> Tasks { get; set; } = new MList<RoleTaskEmbedded>();

    [PreserveOrder, NoRepeatValidator]
    public MList<RoleRequirementsEmbedded> Requirements { get; set; } = new MList<RoleRequirementsEmbedded>();

    [ImplementedBy(typeof(OrganizationalUnitEntity), typeof(PracticeEntity))]
    public Lite<Entity>? Scope { get; set; }

    [StringLengthValidator(Max = 100), Unit("hours/year")]
    public string MaxHours { get; set; }

    [StringLengthValidator(Max = 100)]
    public string AssignmentDuration { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Type} {Name}");
}

public class RoleTaskEmbedded : EmbeddedEntity
{
    [StringLengthValidator(MultiLine = true)]
    public string Description { get; set; }

}

public class RoleRequirementsEmbedded : EmbeddedEntity
{
    [StringLengthValidator(MultiLine = true)]
    public string Description { get; set; }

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
