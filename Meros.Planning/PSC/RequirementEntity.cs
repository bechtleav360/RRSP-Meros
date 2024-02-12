using Meros.Project;
using Microsoft.SqlServer.Types;

namespace Meros.Planning.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectRequirementEntity : Entity, IProjectScope
{
    public Lite<ProjectEntity> Project { get; set; }

    [ImplementedBy(typeof(ProjectRequirementEntity))]
    public Lite<IProjectScope>? Parent { get; set; }

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [Description("IN / OUT")]
    public RequirementScope InOut { get; set; }

    public RequirementOrigin Origin { get; set; }

    public bool IsFunctional { get; set; }

    [StringLengthValidator(Max = 200)]
    public string Title { get; set; }

    public Lite<ProjectGoalEntity>? TargetGoal { get; set; }

    public RequirementSize? Size { get; set; }

    public int? Order { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? TestCase { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Ideal { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Goal { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Minimum { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"R.{RouteId}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class ProjectRequirementOperation
{
    public static readonly ExecuteSymbol<ProjectRequirementEntity> Save;
    public static readonly DeleteSymbol<ProjectRequirementEntity> Delete;
}

public enum RequirementScope
{
    IN,
    OUT
}

public enum RequirementOrigin
{
    Internal,
    External
}

public enum RequirementSize
{
    XS,
    S,
    M,
    L,
    XL
}
