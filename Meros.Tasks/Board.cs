using Meros.Project;
using Signum.Authorization;

namespace Meros.Tasks;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class BoardEntity : Entity
{  
    [StringLengthValidator(Min = 3, Max = 100), XmlStringValidator]
    public string Name { get; set; }

    public BoardState State { get; set; }

    public Lite<IDomainEntity> Domain { get; set; }

    [UniqueIndex]
    public Guid? TfsLegacyId { get; set; }

    [UniqueIndex]
    public string? JiraLegacyId { get; set; }

    [Ignore, QueryableProperty]
    [NoRepeatValidator, PreserveOrder]
    public MList<ColumnEntity> Columns { get; set; } = new MList<ColumnEntity>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Domain} > {Name}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(Columns))
        {
            if(!Columns.Any(c => c.TaskState == TaskState.Open) || 
                !Columns.Any(c => c.TaskState == TaskState.InProgress) || 
                    !Columns.Any(c => c.TaskState == TaskState.Done))
                return BoardMessage.AtLeastForOneColumnTaskStateShouldBeSetToOpenInProgressAndDone.NiceToString();
        }

        return base.PropertyValidation(pi);
    }
}

public enum BoardState
{
    Active,
    Discarded,
}

[AutoInit]
public static class BoardOperation
{
    public static readonly ExecuteSymbol<BoardEntity> Save;
    public static readonly ExecuteSymbol<BoardEntity> Discard;
    public static readonly ExecuteSymbol<BoardEntity> Reactivate;
    public static readonly ConstructSymbol<BoardEntity>.From<IDomainEntity> CreateBoardFromProject;
    public static readonly DeleteSymbol<BoardEntity> Delete;
    public static readonly DeleteSymbol<BoardEntity> ArchiveTasksAndDelete;
}

public class BoardFilterModel : ModelEntity
{
    [StringLengthValidator(Max = 200), XmlStringValidator]
    public string? Search { get; set; }

    public Lite<UserEntity>? AssignedTo { get; set; }

    public Lite<TaskEntity>? ParentTask { get; set; }

    public string? ParentTaskRoute { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<TaskLabelEntity> Labels { get; set; } = new MList<TaskLabelEntity>();
}

public class TaskPoolFilterModel : ModelEntity
{
    [StringLengthValidator(Max = 200), XmlStringValidator]
    public string? Search { get; set; }

    [XmlStringValidator]
    public string? Type { get; set; }
}

public enum BoardMessage
{
    [Description("No boards? Maybe the {0} is discarded,\nor you are not member of the {1}.")]
    NoBoardsMaybeThe0IsDiscardedOrYouAreNotMemberOFThe1,
    CreateTaskWithMeAsOwner,
    [Description("There are {0} tasks archived as done, and {1} task archived as discarded {2}in {3}.")]
    ThereAre0TasksArchivedAsDoneAnd1TaskArchivedAsDiscardedIn23,
    [Description("maching the filters ")]
    MachingTheFilters,
    [Description("archived after {0} days")]
    ArchivedAfter0Days,
    NoOne,
    None,
    ShowOnlyBillableTasks,
    AllTasks,
    BillableTasks,
    NotBillableTasks,
    Close,
    [Description("At least for one column, task state should be set to 'Open', 'In Progress' and 'Done'.")]
    AtLeastForOneColumnTaskStateShouldBeSetToOpenInProgressAndDone,
    [Description("{0} tasks in pool")]
    _0TasksInPool,
    Show,
    Hide,
    AllTypes,
    ViewBoard
}
