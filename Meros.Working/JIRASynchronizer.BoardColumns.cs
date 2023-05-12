using Meros.Project;

namespace Meros.Working;

public partial class JIRASynchronizer
{
    
    public bool IsBusiness { get; set; }


    public int SyncBoards()
    {
        this.currentSyncState.SetState("SyncBoards...");

        if(this.JiraProject.ProjectTypeKey == "business")
        {
            this.IsBusiness = true;

            if (!Database.Query<BoardEntity>().Any(a => a.Project.Is(this.project)))
            {
                using (OperationLogic.AllowSave<BoardEntity>())
                {
                    new BoardEntity
                    {
                        Name = "Board",
                        Project = project.ToLite(),
                        State = BoardState.Active,
                        Columns = new MList<Lite<ColumnEntity>>(),
                    }.Save();
                }
                return 1;
            }
            return 0;
        }

        var status = GetAllStatuses(this.JiraProject).Result;

        var boardList = GetBoards(project).Result.Values.Select(b => new
        {
            Board = b,
            Statuses = GetBoardStatuses(b).Result,
        }).ToList();

        var newColumns = new List<ColumnEntity>();


        int columnChanges = Synchronize(
            "SyncColumns",
            newDictionary: status.ToDictionaryEx(st => {return  this.project.Mixin<ProjectWorkingMixin>().ProjectPrefix + st.Id!; } ),
            oldDictionary: Database.Query<ColumnEntity>().Where(oc => oc.Project.Is(project)).Where(a => a.JiraLegacyId != null/*eternity*/).ToDictionary(o => o.JiraLegacyId!),
            createNew: (k, n) =>
            {
                newColumns.Add(new ColumnEntity
                {
                    JiraLegacyId = this.project.Mixin<ProjectWorkingMixin>().ProjectPrefix + n.Id,
                    Name = n.Name!,
                    Project = project.ToLite(),
                });

                return true;
            },
            removeOld: (k, o) =>
            {
                if (!o.Tasks().Any() && !Database.Query<BoardEntity>().Any(b => b.Columns.Contains(o.ToLite())))
                {
                    o.Delete();
                    return true;
                }

                return false;
            },
            merge: (k, n, o) =>
            {
                o.Name = n.Name!.Trim();
                if (GraphExplorer.IsGraphModified(o))
                {
                    using (OperationLogic.AllowSave<ColumnEntity>())
                        o.Save();

                    return true;
                }

                return false;
            });

        newColumns.BulkInsertQueryIds(c => new { c.JiraLegacyId });

        var columns = Database.Query<ColumnEntity>().Where(c => c.Project.Is(project)).Where(a => a.JiraLegacyId != null).ToDictionary(a => a.JiraLegacyId!);

        var newBoards = new List<BoardEntity>();

        int boardChanges = Synchronize(
            "SyncBoardsColumns",
            newDictionary: boardList.ToDictionary(bl => { return project.Mixin<ProjectWorkingMixin>().ProjectPrefix + bl.Board.Id; }),
            oldDictionary: Database.Query<BoardEntity>().Where(b => b.Project.Is(project)).ToDictionaryEx(o => o.JiraLegacyId!),
            createNew: (k, n) =>
            {
                newBoards.Add(new BoardEntity
                {
                    JiraLegacyId = this.project.Mixin<ProjectWorkingMixin>().ProjectPrefix + n.Board.Id!,
                    Name = n.Board.Name!,
                    Project = project.ToLite(),
                    State = BoardState.Active,
                    Columns = n.Statuses.Select(c => columns.GetOrThrow(this.project.Mixin<ProjectWorkingMixin>().ProjectPrefix + c.Id).ToLite()).ToMList(),
                });

                return true;
            },
            removeOld: (k, o) =>
            {
                o.Delete();
                return true;
            },
            merge: (k, n, o) =>
            {
                o.State = BoardState.Active;
                o.Name = n.Board.Name!;
                o.Columns.ResetRange(n.Statuses.Select(c => columns.GetOrThrow(this.project.Mixin<ProjectWorkingMixin>().ProjectPrefix + c.Id).ToLite()).ToMList());

                if (GraphExplorer.IsGraphModified(o))
                {
                    using (OperationLogic.AllowSave<BoardEntity>())
                        o.Save();

                    return true;
                }

                return false;
            });

        BulkInserter.BulkInsertQueryIds(newBoards, n => n.JiraLegacyId!);

        return columnChanges + boardChanges;
    }


    public async Task<JiraBoardList> GetBoards(ProjectEntity project)
    {
        JiraBoardList boardList = await GetJson<JiraBoardList>(baseURL + "/rest/agile/1.0/board");

        boardList.Values = boardList.Values.Where(b => b.Location!.ProjectName == project.Mixin<ProjectWorkingMixin>().SyncIntegration!.ProjectName).ToList();

        return boardList;
    }

    public async Task<List<JiraStatus>> GetBoardStatuses(JiraBoard board)
    {
        JiraBoardColumns boardColumns = await GetJson<JiraBoardColumns>(baseURL + "/rest/agile/1.0/board/" + board.Id + "/configuration");

        var statusesSelf =  boardColumns.ColumnConfig!.Columns.SelectMany(c => c.Statuses).Select(st => st.Self!).ToList();

        var statuses = statusesSelf.Select(sts =>
        {
            JiraStatus status =  GetJson<JiraStatus>(sts).Result;

            return status;
        });

        return statuses.Where(st => st.StatusCategory!.Name != "Done").ToList();
    }

    public async Task<List<JiraStatus>> GetAllStatuses(JiraProject proj)
    {
        var statuses = await GetJson<List<JiraStatus>>(baseURL + "/rest/api/latest/status");

        return statuses
            .Where(st => st.StatusCategory!.Name != "Done")
            .Where(st => st.Scope == null || st.Scope is { Type: "PROJECT", Project: { Id: var id } } && id == proj.Id)
            .ToList();
    }
}



public class JiraBoardList
{
    public int MaxResults { get; set; }

    public int StartAt { get; set; }

    public int Total { get; set; }

    public bool IsLast { get; set; }

    public List<JiraBoard> Values { get; set; } = new List<JiraBoard>();
}

public class JiraBoard
{
    public string? Id { get; set; }

    public string? self { get; set; }

    public string? Name { get; set; }

    public string? Type { get; set; }

    public BoardLocation? Location { get; set; }

    public override string ToString() => Name ?? "";
}


public class BoardLocation
{
    public string? ProjectId { get; set; }

    public string? DisplayName { get; set; }

    public string? ProjectName { get; set; }

    public string? ProjectKey { get; set; }

    public string? ProjectTypeKey { get; set; }

    public string? AvatarUri { get; set; }

    public string? Name { get; set; }

    public override string ToString() => ProjectName + " - " + Name;
}


public class JiraBoardColumns
{
    public string? Id { get; set; }

    public string? Name { get; set; }

    public string? Self { get; set; }

    public JiraColumnConfig? ColumnConfig { get; set; }

    public BoardLocation? Location { get; set; }
}


public class JiraColumnConfig
{
    public List<JiraColumn> Columns { get; set; } = new List<JiraColumn>();

    public string? ConstraintType { get; set; }
}


public class JiraColumn
{
    public string? Name { get; set; }

    public int Min { get; set; }

    public int Max { get; set; }

    public List<JiraStatus> Statuses { get; set; } = new List<JiraStatus>();
}


public class JiraStatus
{
    public string? Id { get; set; }

    public string? Self { get; set; }

    public string? Name { get; set; }

    public string? Project { get; set; }

    public JiraStatusCategory? StatusCategory { get; set; }

    public JiraStatusScope? Scope { get; set; }
}

public class JiraStatusScope
{
    public string Type = null!;
    public JiraStatusScopeProject? Project;
}

public class JiraStatusScopeProject
{
    public string? Id { get; set; }
}

