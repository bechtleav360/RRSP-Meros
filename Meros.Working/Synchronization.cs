using Meros.Project;
using Signum.Processes;
using Signum.Scheduler;

namespace Meros.Working;


[EntityKind(EntityKind.System, EntityData.Transactional)]
public class SynchronizationEntity : Entity
{
    public DateOnly MaxDate { get; set; }

    public DateTime TransactionStart { get; set; }

    public Lite<ProjectEntity> Project { get; set; }
    
    public int? NumChanges { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Project} MaxDate={MaxDate.ToShortDateString()}");
}

[AutoInit]
public static class SynchronizationOperation
{
    // ask Olmo
    public static readonly ConstructSymbol<SynchronizationEntity>.From<ProjectEntity> Sync;
}

[AutoInit]
public static class DevelopmentProcess
{
    public static readonly ProcessAlgorithmSymbol SyncProjects;
    public static readonly ProcessAlgorithmSymbol ArchiveTasks;
}

[AutoInit]
public static class DevelopmentTask
{
    public static readonly SimpleTaskSymbol SyncProjects;
    public static readonly SimpleTaskSymbol ArchiveTasks;
}
