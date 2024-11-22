using Meros.Project;

namespace Meros.Tasks;

public static class BoardLogic
{
    [AutoExpressionField]
    public static ColumnInfo ToColumnInfo(this ColumnEntity column) => As.Expression(() => new ColumnInfo
    {
        Lite = column.ToLite(),
        Name = column.Name,
        ArchiveTasksOlderThan = column.ArchiveTasksOlderThan,
        AssignedToMandatory = column.AssignedToMandatory,
        Tasks = null!,//column.Tasks().OrderBy(a => a.Order).Select(c => c.ToTaskInfo()).ToList(), //splitted for performance 
    });

    [AutoExpressionField]
    public static BoardInfo ToBoardInfo(this BoardEntity board) => As.Expression(() => new BoardInfo
    {
        Lite = board.ToLite(),
        Project = board.Project,
        Name = board.Name,
        Columns = board.MListElements(b => b.Columns).OrderBy(mle => mle.RowOrder).Select(c => c.Element.Entity.ToColumnInfo()).ToList(),
        ComplexTaskCreate = board.Project.Entity.Mixin<ProjectTaskMixin>().ComplexTaskCreate,
        HidePriority = board.Project.Entity.Mixin<ProjectTaskMixin>().HidePriority,
    });


    [AutoExpressionField]
    public static IQueryable<BoardEntity> Boards(this ProjectEntity p) =>
        As.Expression(() => Database.Query<BoardEntity>().Where(a => a.Project.Is(p)));

    [AutoExpressionField]
    public static IQueryable<ColumnEntity> Columns(this ProjectEntity p) =>
        As.Expression(() => Database.Query<ColumnEntity>().Where(a => a.Project.Is(p)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodInfo.GetCurrentMethod()))
        {


            sb.Include<BoardEntity>()
                 .WithUniqueIndex(b => new { b.Name, b.Project })
                 .WithExpressionFrom((ProjectEntity pe) => pe.Boards())
                .WithQuery(() => b => new 
                {
                    Entity = b,
                    b.Id,
                    b.Name,
                    b.State,
                    b.Project,
                });

            ProjectLogic.OnDeleteWithAlternative += (ProjectEntity toDelete, Lite<ProjectEntity> alternative) =>
            {
                var alternativeBoards = Database.Query<BoardEntity>().Where(pm => pm.Project.Is(alternative)).ToDictionary(b => b.Name, b => b.ToLite());               
                
                var boardsQuery = Database.Query<BoardEntity>().Where(b => b.Project.Is(toDelete) && alternativeBoards.Keys.Contains(b.Name));

                foreach (var board in boardsQuery.ToList())
                    Administrator.MoveAllForeignKeys(board.ToLite(), alternativeBoards.GetOrThrow(board.Name));

                boardsQuery.UnsafeDelete();
            };

            sb.Include<ColumnEntity>()
                .WithExpressionFrom((ProjectEntity pe) => pe.Columns())
                .WithQuery(() => c => new
                {
                    Entity = c,
                    c.Id,
                    c.Name,
                    c.Project,
                    c.ArchiveTasksOlderThan,
                });

            new Graph<ColumnEntity>.Execute(ColumnOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();


            new Graph<ColumnEntity>.Execute(ColumnOperation.ArchiveAllTasks)
            {
                Execute = (col, _) => {

                    var tasks = Database.Query<TaskEntity>().Where(a => a.Column.Is(col)).ToList();
                    var op = col.ArchiveTasksOlderThan.HasValue ? TaskOperation.ArchiveDone : TaskOperation.ArchiveDiscard;
                    foreach (var t in tasks)
                    {
                        t.Execute(op);
                    }
                },
            }.Register();

            new Graph<ColumnEntity>.Delete(ColumnOperation.Delete)
            {
                Delete = (e, _) => 
                {
                    NotificationConfigLogic.DeleteAllConfigs(e.ToLite());
                    e.Delete();
                },
            }.Register();

            BoardGraph.Register();
        }
    }
}

public class BoardGraph : Graph<BoardEntity, BoardState>
{
    public static void Register()
    {
        GetState = b => b.State;

        new ConstructFrom<ProjectEntity>(BoardOperation.CreateBoardFromProject)
        {
            ToStates = { BoardState.Active },
            Construct = (p, args) => new BoardEntity
            {
                Project = p.ToLite(),
                Name = args.TryGetArgC<string>() ?? p.Name
            }
        }.Register();

        new Graph<BoardEntity>.Execute(BoardOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (b, _) => { }
        }.Register();

        new Execute(BoardOperation.Discard)
        {
            FromStates = { BoardState.Active },
            ToStates = { BoardState.Discarded},
            Execute = (b, _) =>
            {
                b.State = BoardState.Discarded;

            }
        }.Register();

        new Execute(BoardOperation.Reactivate)
        {
            FromStates = { BoardState.Discarded },
            ToStates = { BoardState.Active },
            Execute = (b, args) =>
            {
                b.State = BoardState.Active;
            }
        }.Register();

        new Delete(BoardOperation.ArchiveTasksAndDeleteAll)
        {
            FromStates = { BoardState.Discarded },
            Delete = (b, args) =>
            {
                var cols = b.Columns.ToList();
                b.Delete();
                foreach (var c in cols)
                {
                    c.ExecuteLite(ColumnOperation.ArchiveAllTasks);
                    c.DeleteLite(ColumnOperation.Delete);
                }
            }
        }.Register();

        new Delete(BoardOperation.Delete)
        {
            CanDelete = b => b.Columns.Count == 0 ? null : "Remove all columns first",
            FromStates = { BoardState.Discarded },
            Delete = (b, args) => b.Delete()
        }.Register();
    }
}

#pragma warning disable CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.

public class ColumnInfo
{
    public Lite<ColumnEntity> Lite;
    public string Name;
    public int? ArchiveTasksOlderThan;
    public bool AssignedToMandatory;
    public List<TaskInfo> Tasks;
}

public class BoardInfo
{
    public Lite<BoardEntity> Lite;
    public Lite<ProjectEntity> Project;
    public string Name;
    public List<ColumnInfo> Columns;
    public bool ComplexTaskCreate;
    public bool HidePriority;
}
#pragma warning restore CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.

