using Meros.Project;
using Meros.Project.Program;
using Signum.Authorization;
using Signum.Entities;
using System.ComponentModel.DataAnnotations.Schema;

namespace Meros.Protocol;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class MilestoneEntity : Entity, ICanBeOrdered
{
    [ImplementedBy(typeof(ProjectEntity), typeof(ProgramEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    [StringLengthValidator(Max = 150), XmlStringValidator]
    public string Name { get; set; }

    [NotNullValidator]
    public DateOnly? TargetDate { get; set; }

    [StringLengthValidator(MultiLine =true), XmlStringValidator]
    public string? Description { get; set; }

    public int Order { get; set; }

    [NumberBetweenValidator(0, 1), Format("p2")]
    [DbType(Precision = 5, Scale = 4)]
    public decimal Progress { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name} {TargetDate}");
}

[AutoInit]
public static class MilestoneOperation
{
    public static readonly ExecuteSymbol<MilestoneEntity> Save;
    public static readonly DeleteSymbol<MilestoneEntity> Delete;
}

public enum MilestoneMessage
{
    AccomplishedMilestones,
    AllAccomplishedMilestones,
    MilestonesProgress,
    AllMilestonesProgress,
    ProgressIsReferencingTheAssociatedMilestones
}
