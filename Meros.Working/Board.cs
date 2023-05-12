using Meros.Project;
using Signum.Authorization;

namespace Meros.Working;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class BoardEntity : Entity
{  
    [StringLengthValidator(Min = 3, Max = 100)]
    public string Name { get; set; }

    public BoardState State { get; set; }

    public Lite<ProjectEntity> Project { get; set; }

    [UniqueIndex(AllowMultipleNulls = true)]
    public Guid? TfsLegacyId { get; set; }

    [UniqueIndex(AllowMultipleNulls = true)]
    public string? JiraLegacyId { get; set; }

    [NoRepeatValidator, PreserveOrder]
    public MList<Lite<ColumnEntity>> Columns { get; set; } = new MList<Lite<ColumnEntity>>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Project} > {Name}");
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
    public static readonly ConstructSymbol<BoardEntity>.From<ProjectEntity> CreateBoardFromProject;
    public static readonly DeleteSymbol<BoardEntity> Delete;
    public static readonly DeleteSymbol<BoardEntity> ArchiveTasksAndDeleteAll;
}

public class BoardFilterModel : ModelEntity
{
    [StringLengthValidator(Max = 200)]
    public string? Search { get; set; }

    public Lite<UserEntity>? AssignedTo { get; set; }

    public Lite<TaskEntity>? ParentTask { get; set; }

    public string? ParentTaskRoute { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<LabelEntity> Labels { get; set; } = new MList<LabelEntity>(); 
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
}

[AllowUnathenticated]
public enum Agile360Message
{
    [Description("Welcome to Agile 360")]
    WelcomeToAgile360,
    [Description("A 360° solution to manage the development of software")]
    A360SolutionToManageTheDevelopmentOfSoftware,
}
