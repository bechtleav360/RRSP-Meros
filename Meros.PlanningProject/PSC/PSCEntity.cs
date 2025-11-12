using Meros.PlanningProject.WorkPackage;
using Meros.Project;
using Microsoft.SqlServer.Types;
using Signum.Authorization;
using Signum.Files;

namespace Meros.PlanningProject.PSC;

public interface IProjectScope : IEntity
{
    public Lite<IDomainEntity>? Domain { get; }

    public Lite<IProjectScope>? Parent { get; }

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    public string? RouteId { get; set; }

    public string Title { get;}
}

public enum PSCMessage
{
    [Description("Expand level {0}")]
    ExpandLevel0,
    [Description("Collapse level {0}")]
    CollapseLevel0,
    [Description("Please confirm you want to delete node {0} with all sub nodes.")]
    PleaseConfirmYouWantToDeleteNode0WithAllSubNodes,
    [Description("You can not delete this node because some child of this node are locked by other users. Locked nodes route id are {0}")]
    YouCanNotDeleteThisNodeBecauseSomeChildOfThisNodeAreLockedByOtherUsersLockedNodeRouteIdAre0,
    ImportFromExcel,
    ExportToExcel,
    [Description("{0} rows are imported.")]
    _0RowsAreImported,
    [Description("{0} rows have error and are not imported.")]
    _0RowsHaveErrorAndAreNotImported,
    [Description("{0} rows already exsit and are not imported.")]
    _0RowsAlreadyExistAndAreNotImported,
    [Description("Parent of {0} not found")]
    ParentOf0NotFound,
    [Description("Previous node of {0} not found")]
    PreviousNodeOf0NotFound,
    [Description("Because {0} is a root node and is missed, import process cannot continued and is stopped.")]
    Because0IsARootNodeAndIsMissedImportProcessCannotContinuedAndIsStopped,
    ExcelTemplateIsNotDefined,
    DownloadTemplate,
    ImportFromServiceTemplate,
    AddChild,
    InsertSibling,
    Child,
    Sibling,
    [Description("Child of {0}")]
    ChildOf0,
    [Description("Sibling of {0}")]
    SiblingOf0,
    Chart,
    RootNode,
    ShowDetail,
    HideDetail,
    ScopeCatalogue,
    Show,
    Hide,
    SelectAnotherRowToSaveTheChanges,
    [Description("Row {0}, Parent node of Id {1} not found.")]
    Row0ParentNodeOfId1NotFound,
    [Description("Row {0}, Previous node of Id {1} not found.")]
    Row0PreviousNodeOf1NotFound,
    [Description("Row {0}, '{1}' is not set.")]
    Row01IsNotSet,
    [Description("Row {0}, Goal node with Id {1} not found.")]
    Row0GoalNodeWithId1NotFound,
    [Description("Row {0}, Dependent node with Id {1} not found.")]
    Row0DependentNodeWithId1NotFound,
    [Description("Id {0} in following rows is repeated. {1} ")]
    Id0InFollowingRowsIsRepeated1,
    AccomplishedGoals,
    Expand,
    Collapse
}

public class PSCConnection
{
    public string Key;
    public string ConnectionId;
    public Lite<UserEntity> User;
    public List<Lite<Entity>> Locked = [];
}

public class PSCImportModel : ModelEntity
{
    [ImplementedBy(typeof(ProgramEntity), typeof(ProjectEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    public FileEmbedded File { get; set; }

    public bool UpdateExistingRecords { get; set; }
}

public class PSCImportResultModel : ModelEntity
{
    public int ImportedCount { get; set; }
    
    public int AlreadyExistsCount { get; set; }

    public int ErrorCount { get; set; }

    public List<string> Errors { get; set; } = [];
}

public class PSCMoveModel : ModelEntity
{
    public PSCMoveTo MoveTo { get; set; }
    [ImplementedBy(typeof(DeliverableEntity), typeof(GoalEntity), typeof(RequirementEntity), 
        typeof(ServiceEntity), typeof(ServiceTemplateEntity), typeof(ProjectWorkPackageEntity), typeof(AssumptionEntity), typeof(ConstraintEntity))]
    public Lite<IProjectScope> Sibling { get; set; }
}

[InTypeScript(true)]
public enum NewNodePosition
{
    SiblingBefore,
    SiblingAfter,
    Child
}

public enum PSCMoveTo
{
    Before,
    After,
}
public class DomainRolePlanningMixin : MixinEntity
{
    DomainRolePlanningMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public AccessLevel Planning { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        var dr = (DomainRoleEntity)MainEntity;

        if (pi.Name == nameof(Planning) && Planning != AccessLevel.None)
            return dr.CompatibleWith(pi, (GoalEntity g) => g.Domain);

        return base.PropertyValidation(pi);
    }

}
