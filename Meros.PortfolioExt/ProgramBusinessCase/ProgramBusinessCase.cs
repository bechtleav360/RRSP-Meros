using Meros.PlanningProject.PSC;
using Meros.Project.Program;
using Meros.Protocol;
using Meros.Risk;

namespace Meros.PortfolioExt.ProgramBusinessCase;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProgramBusinessCaseEntity : Entity
{
    [UniqueIndex]
    public Lite<ProgramEntity> Program { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Situation { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Urgency { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ImpactOnStrategicObjectives { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ImpactOnProcesses { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ProgramScope { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Assumptions { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Constraints { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Program}");
}

[AutoInit]
public static class ProgramBusinessCaseOperation
{
    public static readonly ExecuteSymbol<ProgramBusinessCaseEntity> Save;
    public static readonly DeleteSymbol<ProgramBusinessCaseEntity> Delete;
}

public enum ProgramBusinessCaseMessage
{
    BasicData,
    Direction,
    EditGoals
}
