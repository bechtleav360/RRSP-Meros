using Signum.Authorization;
using Signum.Processes;
using Signum.Scheduler;

namespace Agile360.Working;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class WorkLogReminderEntity : Entity
{
    [UniqueIndex]
    public Lite<UserEntity> User { get; set; }

    public int ReminderLevel { get; set; } = 0;

    public DateOnly StartDate { get; set; }

    [Format("p"), NumberBetweenValidator(0, 1)]
    public decimal? MinimumContractPercantage { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 0)]
    public int CheckDistance { get; set; } = 2;
}


[AutoInit]
public static class WorkLogReminderOperation
{
    public static readonly ConstructSymbol<WorkLogReminderEntity>.From<UserEntity> CreateWorkLogReminderFromUser;
    public static readonly ExecuteSymbol<WorkLogReminderEntity> Save;
    public static readonly ExecuteSymbol<WorkLogReminderEntity> CheckWorkLogs;
    public static readonly DeleteSymbol<WorkLogReminderEntity> Delete;
}

[AutoInit]
public static class WorkLogUserOperation
{
    public static readonly ExecuteSymbol<UserEntity> CheckWorkLogs;
}

[AutoInit]
public static class WorkLogReminderTask
{
    public static SimpleTaskSymbol CheckWorkLogs;
}

[AutoInit]
public static class WorkLogReminderProcessAlgorithm
{
    public static readonly ProcessAlgorithmSymbol CheckWorkLogs;
}
