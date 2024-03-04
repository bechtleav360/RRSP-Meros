using Meros.Project;
using Microsoft.SqlServer.Types;

namespace Meros.Planning.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectDeliverableEntity : Entity, IProjectScope
{
    public Lite<ProjectEntity> Project { get; set; }

    [ImplementedBy(typeof(ProjectDeliverableEntity))]
    public Lite<IProjectScope>? Parent { get; set; }

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [StringLengthValidator(MultiLine =true)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [ImplementedBy(typeof(ProjectMemberEntity), typeof(ExternalProjectMemberEntity))]
    public Lite<IProjectMember>? Owner { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? OtherInformation { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"D.{RouteId}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class ProjectDeliverableOperation
{
    public static readonly ExecuteSymbol<ProjectDeliverableEntity> Save;
    public static readonly ExecuteSymbol<ProjectDeliverableEntity> CreateSibling;
    public static readonly DeleteSymbol<ProjectDeliverableEntity> Delete;
}
