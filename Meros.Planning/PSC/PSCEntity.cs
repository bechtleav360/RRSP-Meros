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

public enum PSCMessage
{
    ProjectScopeCatalogue,
    ExpandAll,
    CollapseAll,
    [Description("Please confirm you want to delete node {0} with all sub nodes.")]
    PleaseConfirmYouWantToDeleteNode0WithAllSubNodes
}

public class PSCConnection
{
    public string ProjectId;
    public string ConnectionId;
    public Lite<UserEntity> User;
    public string? FocusedId;
}
