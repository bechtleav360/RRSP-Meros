using Meros.Project;
using Meros.Risk;
using Microsoft.SqlServer.Types;

namespace Meros.PlanningProject.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class AssumptionEntity : Entity, IProjectScope
{
    public Lite<IDomainEntity> Domain { get; set; }

    public Lite<AssumptionEntity>? Parent { get; set; }

    Lite<IProjectScope>? IProjectScope.Parent => Parent;

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [StringLengthValidator(), XmlStringValidator]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? Description { get; set; }

    [ImplementedBy(typeof(MemberEntity), typeof(ExternalMemberEntity))]
    public Lite<IDomainMember>? ValidatedBy { get; set; }

    public DateOnly? Deadline { get; set; }

    public AssumptionStatus? ValidationStatus { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? OtherInformation { get; set; }

    public bool IsRisk { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"A.{RouteId}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class AssumptionOperation
{
    public static readonly ConstructSymbol<RiskEntity>.From<AssumptionEntity> CreateRiskFromAssumption;
    public static readonly ExecuteSymbol<AssumptionEntity> Save;
    public static readonly ExecuteSymbol<AssumptionEntity> CreateSibling;
    public static readonly ExecuteSymbol<AssumptionEntity> Move;
    public static readonly DeleteSymbol<AssumptionEntity> Delete;
}

public enum AssumptionStatus
{
    Open,
    InProgress,
    Done,
    OnHold
}


public class RiskAssumptionMixin : MixinEntity
{
    RiskAssumptionMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<AssumptionEntity>? Assumption { get; set; }
}

public enum AssumptionMessage
{
    [Description("Risk from assumption: {0}")]
    RiskFromAssumption0
}
