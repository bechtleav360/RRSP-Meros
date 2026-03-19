using Meros.Project;
using Microsoft.SqlServer.Types;

namespace Meros.PlanningProject.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RequirementEntity : Entity, IProjectScope
{
    public Lite<IDomainEntity> Domain { get; set; }

    public Lite<RequirementEntity>? Parent { get; set; }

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

    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string? Source { get; set; }

    [StringLengthValidator(), XmlStringValidator]
    public string Title { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<GoalEntity>> TargetGoals { get; set; } = [];

    public EstimationSizeEntity? Estimation { get; set; }

    public int? Order { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? AcceptanceCriteria { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<RequirementEntity>> Dependencies { get; set; } = [];

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"R.{RouteId}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class RequirementOperation
{
    public static readonly ExecuteSymbol<RequirementEntity> Save;
    public static readonly ExecuteSymbol<RequirementEntity> CreateSibling;
    public static readonly ExecuteSymbol<RequirementEntity> Move;
    public static readonly DeleteSymbol<RequirementEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class EstimationSizeEntity : Entity
{
    [StringLengthValidator(Max = 10), XmlStringValidator]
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
