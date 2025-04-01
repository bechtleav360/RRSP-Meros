using DocumentFormat.OpenXml.Wordprocessing;
using Meros.Project;
using Newtonsoft.Json;

namespace Meros.Tasks;

public partial class GitLabSynchronizer
{   
    public int SyncBoards()
    {
        this.currentSyncState.SetState("SyncBoards...");

        var boardList = GetBoards().Result.Select(b => new
        {
            Board = b,
            Columns = GetBoardColumns(b).Result,
        }).ToList();

        var columnList = boardList.SelectMany(b => b.Columns).Distinct(c => c.Id);
        var newColumns = new List<ColumnEntity>();



        int columnChanges = Synchronize(
            "SyncColumns",
            newDictionary: columnList.ToDictionaryEx(c => {return  this.project.Mixin<ProjectTaskMixin>().ProjectPrefix + c.Id!; } ),
            oldDictionary: Database.Query<ColumnEntity>().Where(oc => oc.Project.Is(project)).Where(a => a.JiraLegacyId != null/*eternity*/).ToDictionary(o => o.JiraLegacyId!),
            createNew: (k, n) =>
            {
                newColumns.Add(new ColumnEntity
                {
                    JiraLegacyId = this.project.Mixin<ProjectTaskMixin>().ProjectPrefix + n.Id,
                    Name = n.Label!,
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
                o.Name = n.Label!.Trim();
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
            newDictionary: boardList.Count() == 0 ? [] : boardList.ToDictionary(bl => { return project.Mixin<ProjectTaskMixin>().ProjectPrefix + bl.Board.Id; }),
            oldDictionary: Database.Query<BoardEntity>().Where(b => b.Project.Is(project) && b.JiraLegacyId.HasText()).ToDictionaryEx(o => o.JiraLegacyId!),
            createNew: (k, n) =>
            {
                newBoards.Add(new BoardEntity
                {
                    JiraLegacyId = this.project.Mixin<ProjectTaskMixin>().ProjectPrefix + n.Board.Id!,
                    Name = n.Board.Name!,
                    Project = project.ToLite(),
                    State = BoardState.Active,
                    Columns = n.Columns.Select(c => columns.GetOrThrow(this.project.Mixin<ProjectTaskMixin>().ProjectPrefix + c.Id).ToLite()).ToMList(),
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
                o.Columns.ResetRange(n.Columns.Select(c => columns.GetOrThrow(this.project.Mixin<ProjectTaskMixin>().ProjectPrefix + c.Id).ToLite()).ToMList());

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


    public async Task<List<GitLabBoard>> GetBoards()
    {
        List<GitLabBoard> boards = await GetJson<List<GitLabBoard>>($"{baseURL}/api/v4/projects/{this.GitLabProject.Id}/boards");
        return boards;
    }

    public async Task<List<GitLabColumn>> GetBoardColumns(GitLabBoard board)
    {
        List<GitLabColumn> columns = await GetJson<List<GitLabColumn>>($"{baseURL}/api/v4/projects/{this.GitLabProject.Id}/boards/{board.Id}/lists");

        if(!columns.Any(c => c.Label == "Open"))
            columns.Add(new GitLabColumn { Label = "Open", Position = columns.Count + 1 });
        if(!columns.Any(c => c.Label == "Closed"))
            columns.Add(new GitLabColumn { Label = "Closed", Position = columns.Count + 1 });

        return columns;
    }
}


public class GitLabBoard
{
    public int Id { get; set; }

    public string Name { get; set; }

    public int Position { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Id} {Name}");
}

public class GitLabColumn
{
    public int Id { get; set; }

    public string Label { get; set; }

    public int Position { get; set; }

    [JsonProperty("max_issue_count")]
    public int MaxIssueCount { get; set; }

    [JsonProperty("max_issue_weight")]
    public int MaxIssueWeight { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Id} {Label}");
}

