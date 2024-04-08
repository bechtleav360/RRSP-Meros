using Meros.Project;

namespace Meros.Planning.Base;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlanningRoleEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<ProjectTeamEntity> Team { get; set; }

    public Lite<ProjectMemberEntity>? Member { get; set; }

    [Unit("PD")]
    [NumberIsValidator(ComparisonType.GreaterThan, 0), NumberIsValidator(ComparisonType.LessThanOrEqualTo, 5)]
    public decimal Capacity { get; set; }

    public bool IsRASCI { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PlanningRoleOperation
{
    public static readonly ExecuteSymbol<PlanningRoleEntity> Save;
    public static readonly DeleteSymbol<PlanningRoleEntity> Delete;
}
