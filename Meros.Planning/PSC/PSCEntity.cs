using DocumentFormat.OpenXml.Drawing;
using Meros.Planning.WBS;
using Meros.Project;
using Microsoft.SqlServer.Types;
using Signum.Authorization;

namespace Meros.Planning.PSC;

public interface IProjectScope : IEntity
{
    public Lite<ProjectEntity> Project { get; }

    public Lite<IProjectScope>? Parent { get; }

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    public string? RouteId { get; set; }

    public string Title { get;}
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectGoalEntity : Entity, IProjectScope
{
    public Lite<ProjectEntity> Project { get; set; }

    [ImplementedBy(typeof(ProjectGoalEntity))]
    public Lite<IProjectScope>? Parent { get; set; }

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [StringLengthValidator(Max = 200)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Summary { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? KeyResults { get; set; }

    public DateOnly? Deadline { get; set; }

    [ImplementedBy(typeof(ProjectMemberEntity), typeof(ExternalProjectMemberEntity))]
    public Lite<IProjectMember>? AcceptedBy { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? OtherInformation { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"G.{RouteId}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class ProjectGoalOperation
{
    public static readonly ExecuteSymbol<ProjectGoalEntity> Save;
    public static readonly DeleteSymbol<ProjectGoalEntity> Delete;
}

public enum PSCMessage
{
    ProjectScopeCatalogue,
    ExpandAll,
    CollapseAll,
    [Description("Please confirm you want to delete node {0} with all sub nodes.")]
    PleaseConfirmYouWantToDeleteNode0WithAllSubNodes
}
