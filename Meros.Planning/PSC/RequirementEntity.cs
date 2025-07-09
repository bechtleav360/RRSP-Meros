using Meros.Project;
using Microsoft.SqlServer.Types;

namespace Meros.Planning.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectRequirementEntity : Entity, IProjectScope
{
    public Lite<ProjectEntity> Project { get; set; }

    public Lite<ProjectRequirementEntity>? Parent { get; set; }

    Lite<IProjectScope>? IProjectScope.Parent => Parent;

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    public DateTime CreationDate { get; set; }

    public RequirementType? Type { get; set; }
    
    public RequirementPriority? Priority { get; set; }

    public RequirementStatus? Status { get; set; }

    [Description("IN / OUT")]
    public RequirementScope InOut { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Source { get; set; }

    [StringLengthValidator()]
    public string Title { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectGoalEntity>> TargetGoals { get; set; } = [];

    public EstimationSizeEntity? Estimation { get; set; }

    public int? Order { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? AcceptanceCriteria { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectRequirementEntity>> Dependencies { get; set; } = [];

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"R.{RouteId}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class ProjectRequirementOperation
{
    public static readonly ExecuteSymbol<ProjectRequirementEntity> Save;
    public static readonly ExecuteSymbol<ProjectRequirementEntity> CreateSibling;
    public static readonly ExecuteSymbol<ProjectRequirementEntity> Move;
    public static readonly DeleteSymbol<ProjectRequirementEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class EstimationSizeEntity : Entity
{
    [StringLengthValidator(Max = 10)]
    public string Name { get; set; }

    public int Min { get; set; }
    
    public int Max { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name} ({Min} - {Max})");
}

[AutoInit]
public static class SizeOperation
{
    public static readonly ExecuteSymbol<EstimationSizeEntity> Save;
    public static readonly DeleteSymbol<EstimationSizeEntity> Delete;
}

public enum RequirementScope
{
    IN,
    OUT
}

public enum RequirementOrigin
{
    Customer,
    Internal,
    Quality
}

public enum RequirementMessage
{
    Summary,
    Minimum,
    Maximum,
    PlanValue,
    RiskFactor,
}

public enum RequirementType
{
    Funcitonal,
    NonFunctional,
    Constraint
}

public enum RequirementPriority
{
    MustHave,
    ShouldHave,
    CouldHave
}

public enum RequirementStatus
{
    New,
    Analyzed,
    Specified,
    Implemented,
    Tested,
    Accepted
}

public class RequirementFilterModel : ModelEntity
{
    public RequirementScope? Scope { get; set; }
}
