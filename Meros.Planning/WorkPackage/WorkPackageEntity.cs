using DocumentFormat.OpenXml.Drawing;
using Meros.Planning.Base;
using Meros.Planning.PSC;
using Meros.Planning.WBS;
using Meros.Project;
using Meros.Risk;
using Microsoft.SqlServer.Types;
using Signum.Authorization;

namespace Meros.Planning.WorkPackage;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectWorkPackageEntity : Entity, IProjectScope
{
    public Lite<ProjectEntity> Project { get; set; }

    public Lite<ProjectWorkPackageEntity>? Parent { get; set; }


    Lite<IProjectScope>? IProjectScope.Parent => Parent;


    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Purpose { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectRequirementEntity> Requirements { get; set; } = [];

    [Unit("PD")]
    public decimal? MinimumEffort { get; set; }

    [Unit("PD")]
    public decimal? RiskDrivenEffort { get; set; }

    [Unit("PD")]
    public decimal? PlannedEffort { get; internal set; }

    [ImplementedBy(typeof(PlanningRoleEntity), typeof(ProjectTeamEntity))]
    public Lite<Entity>? AssignedTo { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectDeliverableEntity> Deliverables { get; set; } = [];

    public WorkPackageType? Type { get; set; }

    public int? SprintNumber { get; set; }
    
    public int? WeekNumber { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectWorkPackageEntity>> Prerequisites { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectRiskEntity>> Risks { get; set; } = [];

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"G.{RouteId}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(Prerequisites) && Prerequisites.Count > 0)
        {
            if (WorkPackageLogic.DetectCycle(this, new HashSet<Lite<ProjectWorkPackageEntity>>()))
                return WorkPackageMessage.CycleDetectedInPredecessors.NiceToString();
        }

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class ProjectWorkPackageOperation
{
    public static readonly ExecuteSymbol<ProjectWorkPackageEntity> Save;
    public static readonly ExecuteSymbol<ProjectWorkPackageEntity> CreateSibling;
    public static readonly DeleteSymbol<ProjectWorkPackageEntity> Delete;
}

public enum WorkPackageType
{
    Epic,
    Story,
    Task
}

public enum WorkPackageMessage
{
    WorkPackages,
    [Description("Sprint {0} from {1} to {2}")]
    Sprint0From1To2,
    WorkPackageDiagramm,
    CycleDetectedInPredecessors,
    Expand,
    Collapse,
    SecondRenderMode
}
