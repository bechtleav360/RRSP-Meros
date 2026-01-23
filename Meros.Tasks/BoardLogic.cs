using Meros.Project;
using System.Collections.Frozen;

namespace Meros.Tasks;

public static class BoardLogic
{
    static ResetLazy<FrozenDictionary<Lite<ColumnEntity>, ColumnEntity>> ColumnCache = null!;
    static ResetLazy<FrozenDictionary<Lite<BoardEntity>, BoardEntity>> BoardCache = null!;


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
        Domain = board.Domain,
        Name = board.Name,
        Columns = board.Columns.OrderBy(c => c.Order).Select(c => c.ToColumnInfo()).ToList(),
        ComplexTaskCreate = ((Entity)(board.Domain.Entity)).Mixin<DomainTaskMixin>().ComplexTaskCreate,
        HidePriority = ((Entity)(board.Domain.Entity)).Mixin<DomainTaskMixin>().HidePriority,
    });

    [AutoExpressionField]
    public static IQueryable<BoardEntity> Boards(this IDomainEntity p) =>
        As.Expression(() => Database.Query<BoardEntity>().Where(a => a.Domain.Is(p)));

    //[AutoExpressionField]
    //public static IQueryable<ColumnEntity> Columns(this ProjectEntity p) =>
    //    As.Expression(() => Database.Query<ColumnEntity>().Where(a => a.Domain.Is(p)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<BoardEntity>()
            .WithUniqueIndex(b => new { b.Name, b.Domain })
            .WithExpressionFrom((IDomainEntity pe) => pe.Boards())
            .WithVirtualMList(b => b.Columns, c => c.Board)
            .WithQuery(() => b => new 
            {
                Entity = b,
                b.Id,
                b.Name,
                b.State,
                b.Domain,
            });
        BoardCache = sb.GlobalLazy(() => Database.Query<BoardEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(BoardEntity)));

        ProjectLogic.OnDeleteWithAlternative += (ProjectEntity toDelete, Lite<ProjectEntity> alternative) =>
        {
            var alternativeBoards = Database.Query<BoardEntity>().Where(pm => pm.Domain.Is(alternative)).ToDictionary(b => b.Name, b => b.ToLite());               
            
            var boardsQuery = Database.Query<BoardEntity>().Where(b => b.Domain.Is(toDelete) && alternativeBoards.Keys.Contains(b.Name));

            foreach (var board in boardsQuery.ToList())
                Administrator.MoveAllForeignKeys(board.ToLite(), alternativeBoards.GetOrThrow(board.Name));

            boardsQuery.UnsafeDelete();
        };

        sb.Include<ColumnEntity>()
            .WithUniqueIndex(b => new { b.Name, b.Board })
            .WithQuery(() => c => new
            {
                Entity = c,
                c.Id,
                c.Name,
                c.Board,
                c.TaskState,
                c.ArchiveTasksOlderThan,
            });

        ColumnCache = sb.GlobalLazy(() => Database.Query<ColumnEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(ColumnEntity)));

        new Graph<ColumnEntity>.Execute(ColumnOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => {
                e.Save();
                var b = e.Board.Retrieve();
                var ic = b.IntegrityCheck();
                if (ic != null)
                    throw new IntegrityCheckException(ic);
            },
        }.Register();


        new Graph<ColumnEntity>.Execute(ColumnOperation.ArchiveAllTasks)
        {
            Execute = (col, _) => {

                var tasks = Database.Query<TaskEntity>().Where(a => a.Column.Is(col)).ToList();
                var op = col.ArchiveTasksOlderThan.HasValue ? TaskOperation.ArchiveDone : TaskOperation.Reject;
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

                var b = e.Board.Retrieve();
                var ic = b.IntegrityCheck();
                if (ic != null)
                    throw new IntegrityCheckException(ic);
            },
        }.Register();

        BoardGraph.Register();

        DomainRoleLogic.RegisterDomain<BoardEntity>(b => b.Domain, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks, compile: true);
        DomainRoleLogic.RegisterDomain<ColumnEntity>(c => c.Board.Entity.Domain, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks, getDomainFunc: c => c.Board.RetrieveFromCache().Domain);
    }

    public static BoardEntity RetrieveFromCache(this Lite<BoardEntity> board)
    {
        return BoardCache.Value.GetOrThrow(board);
    }

    public static ColumnEntity RetrieveFromCache(this Lite<ColumnEntity> column)
    {
        return ColumnCache.Value.GetOrThrow(column);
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
                Domain = p.ToLite(),
                Name = args.TryGetArgC<string>() ?? p.Name
            }
        }.Register();

        new Graph<BoardEntity>.Execute(BoardOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (b, _) => 
            {
                using (OperationLogic.AllowSave<ColumnEntity>())
                    b.Save();
            }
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

        new Delete(BoardOperation.ArchiveTasksAndDelete)
        {
            FromStates = { BoardState.Discarded, BoardState.Active },
            Delete = (b, args) =>
            {
                var cols = b.Columns.ToList();
                foreach (var c in cols)
                {
                    c.ToLite().ExecuteLite(ColumnOperation.ArchiveAllTasks);
                }
                b.Delete();
            }
        }.Register();

        new Delete(BoardOperation.Delete)
        {
            FromStates = { BoardState.Discarded, BoardState.Active },
            CanDelete = b => !Database.Query<TaskEntity>().Any(a=>a.Column!.Board.Is(b))  ? null : ValidationMessage.ThereAre0ThatReferenceThis1.NiceToString(typeof(TaskEntity).NicePluralName(), typeof(BoardEntity).NiceName()),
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
    public Lite<IDomainEntity> Domain;
    public string Name;
    public List<ColumnInfo> Columns;
    public bool ComplexTaskCreate;
    public bool HidePriority;
    public List<TaskInfo> TaskPool;
}
#pragma warning restore CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.

