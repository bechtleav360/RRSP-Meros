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

[EntityKind(EntityKind.String, EntityData.Master)]
public class AccessTokenEntity : Entity
{
    public AccessTokenType AccessTokenType { get; set; }

    public Lite<ProjectEntity>? Project { get; set; }

    [StringLengthValidator(Min = 10, Max = 100), Format(FormatAttribute.Password)]
    public string PersonalAccessToken { get; set; }

    public string? Email { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{AccessTokenType} {Project}");
}

public enum AccessTokenType
{
    TFS,
    JIRA,
    Confluence
}

[AutoInit]
public static class AccessTokenOperation
{
    public static readonly ExecuteSymbol<AccessTokenEntity> Save;
    public static readonly DeleteSymbol<AccessTokenEntity> Delete;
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
