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

[EntityKind(EntityKind.System, EntityData.Transactional)]
public class ProjectScopeEditingEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Target { get; set; }

    public DateTime StartTime { get; set; }

    public Lite<UserEntity> User { get; set; }

    [StringLengthValidator(Max = 100)]
    public string SignalRConnectionID { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} - {Target} - {StartTime}");
}

[AutoInit]
public static class ProjectScopeEditingOperation
{
    public static readonly DeleteSymbol<ProjectScopeEditingEntity> Delete;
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

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"G.{RouteId}");

    [Ignore, QueryableProperty, BindParent]
    [PreserveOrder, NoRepeatValidator]
    public MList<GoalKeyResultEntity> KeyResults { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class ProjectGoalOperation
{
    public static readonly ExecuteSymbol<ProjectGoalEntity> Save;
    public static readonly ExecuteSymbol<ProjectGoalEntity> RefreshId;
    public static readonly DeleteSymbol<ProjectGoalEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class GoalKeyResultEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]
    public Lite<ProjectGoalEntity> Goal { get; set; }

    [StringLengthValidator(Max = 200)]
    public string Name { get; set; }

    public int Order { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class GoalKeyResultOperation
{
    public static readonly ExecuteSymbol<GoalKeyResultEntity> Save;
    public static readonly DeleteSymbol<GoalKeyResultEntity> Delete;
}

public enum PSCMessage
{
    ProjectScopeCatalogue,
    ExpandAll,
    CollapseAll,
    [Description("Please confirm you want to delete node {0} with all sub nodes.")]
    PleaseConfirmYouWantToDeleteNode0WithAllSubNodes
}
