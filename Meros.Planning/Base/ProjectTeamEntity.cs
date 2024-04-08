using Meros.Project;

namespace Meros.Planning.Base;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectTeamEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 20)]
    [Format(FormatAttribute.Color)]
    public string? Color { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectMemberEntity>> Members { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProjectTeamOperation
{
    public static readonly ExecuteSymbol<ProjectTeamEntity> Save;
    public static readonly DeleteSymbol<ProjectTeamEntity> Delete;
}
