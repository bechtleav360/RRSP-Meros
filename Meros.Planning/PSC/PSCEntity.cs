using DocumentFormat.OpenXml.Drawing;
using Meros.Planning.WBS;
using Meros.Project;
using Microsoft.SqlServer.Types;

namespace Meros.Planning.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectGoalEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? GoalId { get; internal set; }

    [StringLengthValidator(Max = 200)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Summary { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"G.{GoalId}");

    [Ignore, QueryableProperty, BindParent]
    [PreserveOrder, NoRepeatValidator]
    public MList<GoalKeyResultEntity> KeyResults { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{GoalId} {Title}");
}

[AutoInit]
public static class ProjectGoalOperation
{
    public static readonly ExecuteSymbol<ProjectGoalEntity> Save;
    public static readonly DeleteSymbol<ProjectGoalEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class GoalKeyResultEntity : Entity
{
    [NotNullValidator(Disabled = true)]
    public Lite<ProjectGoalEntity> Goal { get; set; }

    [StringLengthValidator(Max = 200)]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class GoalKeyResultOperation
{
    public static readonly ExecuteSymbol<GoalKeyResultEntity> Save;
    public static readonly DeleteSymbol<GoalKeyResultEntity> Delete;
}
