using Meros.Project;
using Signum.Authorization.Rules;
using Signum.Processes;
using Signum.Scheduler;

namespace Meros.Tasks;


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
public static class ProjectWorkingOperation
{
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

[AutoInit]
public static class AccessTokenTask
{
    public static readonly AccessTokenTypeSymbol TFS;
    public static readonly AccessTokenTypeSymbol JIRA;
    public static readonly AccessTokenTypeSymbol GitLab;
}

public class UserSyncMixin : MixinEntity
{
    UserSyncMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [PreserveOrder, NoRepeatValidator, UniqueIndex]
    public MList<Guid> LegacyIds { get; set; } = new MList<Guid>();
}

public enum SynchronizationMessage
{
    ApplicationConfigurationEntity
}


[AutoInit]
public static class SyncCondition
{
    public static TypeConditionSymbol FullSynchronization;
}
public class DomainSynchronizationMixin : MixinEntity
{
    DomainSynchronizationMixin(ModifiableEntity mainEntity, MixinEntity? next)
       : base(mainEntity, next)
    {
    }

    [UniqueIndex]
    public Guid? TfsLegacyId { get; set; }

    public SyncIntegrationEmbedded? SyncIntegration { get; set; }
}
