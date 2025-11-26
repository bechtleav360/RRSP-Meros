using Meros.Project;
using Signum.Authorization;

namespace Meros.Tasks;

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class ColumnEntity : Entity
{
    [StringLengthValidator(Min = 2, Max = 100)]
    public string Name { get; set; }

    [UniqueIndex]
    public Guid? TfsLegacyId { get; set; }

    [UniqueIndex]
    public string? JiraLegacyId { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? LegacyWorkItemType { get; set; }

    [ImplementedBy(typeof(ProjectEntity), typeof(ProgramEntity), typeof(PortfolioEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    [Unit("days"), Description("Archive (done) tasks older than")]
    public int? ArchiveTasksOlderThan { get; set; }

    public bool AssignedToMandatory { get; set; }

    public Lite<UserEntity>? AutomaticallyAssignTo { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ColumnOperation
{
    public static readonly ExecuteSymbol<ColumnEntity> Save;
    public static readonly ExecuteSymbol<ColumnEntity> ArchiveAllTasks;
    public static readonly DeleteSymbol<ColumnEntity> Delete;
}
