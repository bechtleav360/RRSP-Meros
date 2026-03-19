using Meros.Project.Program;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Meros.PortfolioExt.ProgramCharter;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProgramCharterEntity : Entity
{
    [UniqueIndex]
    public Lite<ProgramEntity> Program { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ProgramVision { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Justification { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? BusinessContext { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Scope { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Exclusions { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? SuccessCriteria { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Benefits { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ProgramControl { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Escalation { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Program}");
}

[AutoInit]
public static class ProgramCharterOperation
{
    public static readonly ExecuteSymbol<ProgramCharterEntity> Save;
    public static readonly DeleteSymbol<ProgramCharterEntity> Delete;
}

public enum ProgramCharterMessage
{
    BasicData,
    ProgramApproach
}
