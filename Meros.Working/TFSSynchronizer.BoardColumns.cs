using Microsoft.TeamFoundation.Core.WebApi;
using Microsoft.TeamFoundation.Core.WebApi.Types;
using Microsoft.TeamFoundation.Work.WebApi;
using Signum.Entities.Reflection;

namespace Agile360.Working;

public partial class TFSSynchronizer
    {
        public List<(BoardReference board, string team, List<BoardColumn> columns)> GetBoardColumns()
        {
            var projectTFS = this.GetTeamProject();

            TeamHttpClient teamClient = connection.GetClient<TeamHttpClient>(this.currentSyncState.CancellationToken);
            WorkHttpClient workClient = connection.GetClient<WorkHttpClient>(this.currentSyncState.CancellationToken);

            return (from team in CallService("GetTeamsAsync", ()=> teamClient.GetTeamsAsync(projectTFS.Id.ToString()))
                    from board in CallService("TFSService", () => workClient.GetBoardsAsync(new TeamContext(projectTFS.Id, team.Id)))
                    select (board, team.Name, workClient.GetBoardColumnsAsync(new TeamContext(projectTFS.Id, team.Id), board.Name).Result))
                   .ToList();
        }

        private int SyncBoardsColumns()
        {
            this.currentSyncState.SetState("SyncBoardsColumns...");
            var boardColumns = GetBoardColumns();
            int columnChanges;
            {
                var newColumns = new List<ColumnEntity>();
                columnChanges = Synchronize(
                      "SyncColumns",
                      newDictionary: boardColumns.SelectMany(bc => bc.columns).Distinct(c => c.Id).ToDictionaryEx(n => n.Id!.Value),
                      oldDictionary: Database.Query<ColumnEntity>().Where(oc => oc.Project.Is(project)).Where(a => a.TfsLegacyId != null/*eternity*/) .ToDictionary(o => o.TfsLegacyId!.Value),
                      createNew: (k, n) =>
                      {
                          newColumns.Add(new ColumnEntity
                          {
                              TfsLegacyId = n.Id,
                              Name = n.Name,
                              Project = project.ToLite(),
                              LegacyWorkItemType = n.StateMappings.Keys.Distinct().OrderBy().ToString(", ")
                          });

                          return true;
                      },
                      removeOld: (k, o) =>
                      {
                          //o.Delete();

                          return false;
                      },
                      merge: (k, n, o) =>
                      {
                          o.Name = n.Name.Trim();
                          o.LegacyWorkItemType = n.StateMappings.Keys.Distinct().OrderBy().ToString(", ");
                          if (GraphExplorer.IsGraphModified(o))
                          {
                              using (OperationLogic.AllowSave<ColumnEntity>())
                                  o.Save();

                              return true;
                          }
                          return false;
                      });

                newColumns.BulkInsertQueryIds(c => new { c.TfsLegacyId });
            }

            int boardChanges;
            {
                var columns = Database.Query<ColumnEntity>().Where(c => c.Project.Is(project)).Where(a => a.TfsLegacyId != null).ToDictionary(a => a.TfsLegacyId!.Value);

                var newBoards = new List<BoardEntity>();
                boardChanges = Synchronize(
                      "SyncBoardsColumns",
                      newDictionary: boardColumns.ToDictionaryEx(n => n.board.Id),
                      oldDictionary: Database.Query<BoardEntity>().Where(b => b.Project.Is(project)).ToDictionaryEx(o => o.TfsLegacyId!.Value),
                      createNew: (k, n) =>
                      {
                          newBoards.Add(new BoardEntity
                          {
                              TfsLegacyId = n.board.Id,
                              Name = n.team + " / " + n.board.Name,
                              Project = project.ToLite(),
                              State = BoardState.Active,
                              Columns = n.columns.Select(bc => columns.GetOrThrow(bc.Id!.Value).ToLite()).ToMList(),
                          });

                          return true;
                      },
                      removeOld: (k, o) =>
                      {
                          if (o.Columns.Any())
                              o.Columns.Clear();

                          o.State = BoardState.Discarded;
                          if (GraphExplorer.IsGraphModified(o))
                          {
                              using (OperationLogic.AllowSave<BoardEntity>())
                                  o.Save();

                              return true;
                          }

                          return false;
                      },
                      merge: (k, n, o) =>
                      {
                          o.State = BoardState.Active;
                          o.Name = n.team + " / " + n.board.Name;
                          o.Columns.ResetRange(n.columns.Select(bc => columns.GetOrThrow(bc.Id!.Value).ToLite()).ToMList());

                          if (GraphExplorer.IsGraphModified(o))
                          {
                              using (OperationLogic.AllowSave<BoardEntity>())
                                  o.Save();

                              return true;
                          }
                          return false;
                      });

                BulkInserter.BulkInsertQueryIds(newBoards, n => n.TfsLegacyId!.Value);
            }

            return boardChanges + columnChanges;
        }


    }
