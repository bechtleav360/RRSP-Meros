using Meros.Project;
using Meros.Protocol;
using Meros.Risk;
using Microsoft.SqlServer.Types;

namespace Meros.Planning.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectAssumptionEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    public int? Number { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [ImplementedBy(typeof(ProjectMemberEntity), typeof(ExternalProjectMemberEntity))]
    public Lite<IProjectMember>? ValidatedBy { get; set; }

    public DateOnly? Deadline { get; set; }

    public AssumptionStatus? ValidationStatus { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? OtherInformation { get; set; }

    public bool IsRisk { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"A.{Number}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Number} {Title}");
}

[AutoInit]
public static class ProjectAssumptionOperation
{
    public static readonly ConstructSymbol<ProjectRiskEntity>.From<ProjectAssumptionEntity> CreateRiskFromAssumption;
    public static readonly ExecuteSymbol<ProjectAssumptionEntity> Save;
    public static readonly DeleteSymbol<ProjectAssumptionEntity> Delete;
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

    public Lite<ProjectAssumptionEntity>? Assumption { get; set; }
}

public enum AssumptionMessage
{
    [Description("Risk from assumption: {0}")]
    RiskFromAssumption0
}
