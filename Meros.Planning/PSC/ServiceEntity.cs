using Meros.Project;
using Microsoft.SqlServer.Types;

namespace Meros.Planning.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectServiceEntity : Entity, IProjectScope
{
    public Lite<ProjectEntity> Project { get; set; }

    [ImplementedBy(typeof(ProjectServiceEntity))]
    public Lite<IProjectScope>? Parent { get; set; }

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [StringLengthValidator(MultiLine =true)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Owner { get; set; }

    public int? Estimation { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? OtherInformation { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"S.{RouteId}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class ProjectServiceOperation
{
    public static readonly ExecuteSymbol<ProjectServiceEntity> Save;
    public static readonly DeleteSymbol<ProjectServiceEntity> Delete;
}
