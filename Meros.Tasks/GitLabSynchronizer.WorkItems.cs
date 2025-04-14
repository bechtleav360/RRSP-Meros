using Microsoft.SqlServer.Types;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Newtonsoft.Json.Serialization;
using Signum.Authorization;
using System.Collections.ObjectModel;
using System.Globalization;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text.Json.Serialization;

namespace Meros.Tasks;

public partial class GitLabSynchronizer
{
    public int SyncIssues(DateOnly minDate, DateOnly maxDate)
    {
        this.currentSyncState.SetState("SyncIssues...");
        var gitLabIssues = GetIssues(minDate, maxDate).Result;

        SyncLables(gitLabIssues, this.project);

        var currentLabels = Database.Query<LabelEntity>().Where(l => l.Project.Is(project)).ToDictionaryEx(a => a.Name);

        var todoColumn = Database.Query<ColumnEntity>().Where(l => l.Project.Is(project) && l.Name == "To Do").SingleEx();

        var should = gitLabIssues.Select(gli =>
        {
            var state = gli.State switch
            {
                "closed" => TaskState.ArchivedDone,
                _ => TaskState.Active,
            };
            var column = state == TaskState.Active ? todoColumn : null;
            var labels = gli.Labels.Select(lab => currentLabels.GetOrThrow(lab)).ToList();
            if (gli.IssueType.HasText())
                labels.PreAnd(currentLabels.GetOrThrow(gli.IssueType!)).ToList();
            return new GitLabIssueInfo
            {
                TaskNumber = int.Parse(gli.Id),
                Issue = gli,
                ArchivedOn =  gli.ClosedAt,
                Title = gli.Title,
                CreationDate = gli.CreatedAt,
                Description = gli.Description,
                State = state,
                CreatedBy = GetUserById(gli.Author!.Id).ToLite(),
                Column = column,
                Labels = labels,
            };
        }).NotNull().ToList();

        var taskIds = gitLabIssues.Select(a => int.Parse(a.Id)).ToList();
        var tasks = taskIds.Count > 200 ?
            Database.Query<TaskEntity>().Where(t => t.Project.Is(project)).ToList().Where(t => taskIds.Contains(t.TaskNumber)).ToList() :
            Database.Query<TaskEntity>().Where(t => t.Project.Is(project) && taskIds.Contains(t.TaskNumber)).ToList();

        var comments = taskIds.Count > 200 ? 
            Database.Query<CommentEntity>().Where(c => c.Task.Entity.Project.Is(project)).GroupToDictionary(a => a.Task) :
            Database.Query<CommentEntity>().Where(c => c.Task.Entity.Project.Is(project) && taskIds.Contains(c.Task.Entity.TaskNumber)).GroupToDictionary(a => a.Task);

        var maxOrder = Database.Query<TaskEntity>().Where(t => t.Project.Is(project))
            .Where(a => a.Column != null)
            .GroupBy(a => a.Column!)
            .Select(gr => KeyValuePair.Create(gr.Key.ToLite(), gr.Max(a => a.Order)))
            .ToDictionary();

       
        var taskDic = tasks.ToDictionaryEx(o => o.TaskNumber);

        var routeInfoByTaskNumber = Database.Query<TaskEntity>().Where(a => a.Project.Is(this.project)).Select(a => new CurrentRouteInfo { Lite = a.ToLite(), TaskNumber = a.TaskNumber, Route = a.Route }).ToDictionaryEx(a => a.TaskNumber);
        var routeInfoByRoute = routeInfoByTaskNumber.Values.ToDictionaryEx(a => a.Route);

        should.ForEach(iinf =>
        {
            var cri = routeInfoByTaskNumber.TryGetC(iinf.TaskNumber);
            if (cri != null)
                iinf.Route = cri.Route;
        });

        var shouldDic = should.ToDictionaryEx(n => n.TaskNumber);

        var maxChild = routeInfoByTaskNumber.Values.Select(a => a.Route).AgGroupToDictionary(a => a.GetAncestor(1), gr => gr.Max());

        var allNodes = routeInfoByTaskNumber.Values.ToDictionary(a => a.TaskNumber, a => (IInfo)a);
        allNodes.SetRange(shouldDic.Values.ToDictionary(a => a.TaskNumber, a => (IInfo)a));

        var trees = TreeHelper.ToTreeC(allNodes.Values, t =>
        {
            if (t is GitLabIssueInfo iinf)
            {
                return null;
            }

            if (t is CurrentRouteInfo cri)
            {
                if (cri.Route.GetLevel() == 1)
                    return null;

                var parent = routeInfoByRoute.TryGetC(cri.Route.GetAncestor(1));

                if (parent == null) // Parent stollen by another project
                    return null;
                
                var parentNumber = parent.TaskNumber;

                return shouldDic.TryGetC(parentNumber) ?? (IInfo)routeInfoByTaskNumber.GetOrThrow(parentNumber);
            }

            throw new UnexpectedValueException(t);
        });

        SetHierarhyId(trees, SqlHierarchyId.GetRoot(), maxChild);

        var modified = routeInfoByTaskNumber.Values.Where(a => a.RouteChanged).ToList();

        foreach (var item in modified)
        {
            item.Lite.InDB().UnsafeUpdate().Set(a => a.Route, a => item.Route).Execute();
        }

        List<(TaskEntity task, GitLabIssue issue)> toUpdateDescription = new List<(TaskEntity task, GitLabIssue issue)>();


        var attachmentChanges = 0;
        using (OperationLogic.AllowSave<TaskEntity>())
        {
            var taskChanges = Synchronize(
                  "SyncIssues",
                  newDictionary: shouldDic,
                  oldDictionary: taskDic,
                  createNew: (k, info) =>
                  {
                      var n = new TaskEntity
                      {
                          ArchivedOn = info.ArchivedOn?.ToUniversalTime(),
                          Title = info.Title!.Trim(),
                          Project = this.project.ToLite(),
                          ProjectPrefix = this.project.Mixin<ProjectTaskMixin>().ProjectPrefix,
                          TaskNumber = info.TaskNumber,
                          CreationDate = info.CreationDate?.ToUniversalTime() ?? Clock.Now,
                          CreatedBy = info.CreatedBy ?? UserEntity.Current,
                          Description = info.Description,
                          State = info.State,
                          Column = info.Column,
                          Order = info.State == TaskState.Active && info.Column != null ? (maxOrder[info.Column!.ToLite()] = maxOrder.TryGet(info.Column!.ToLite(), -1) + 1) : null,
                          Labels = info.Labels.ToMList(),
                          Route = info.Route!.Value,
                      };

                      n.Save();

                      if (info.Issue != null)
                      {
                          toUpdateDescription.Add((n, info.Issue));
                      }

                      return true;
                  },
                  removeOld: (k, o) =>
                  {
                      o.State = TaskState.ArchivedDiscarded;
                      o.Column = null;
                      if (GraphExplorer.IsGraphModified(o))
                      {
                          o.Save();
                          return true;
                      }

                      return false;
                  },
                  merge: (k, info, o) =>
                  {

                      o.Title = info.Title!.Trim();

                      o.CreatedBy = info.CreatedBy ?? o.CreatedBy;
                      o.CreationDate = info.CreationDate?.ToUniversalTime() ?? o.CreationDate;

                      o.Route = info.Route!.Value;

                      if (info.Issue != null)
                          toUpdateDescription.Add((o, info.Issue));
                  
                      o.State = info.State;
                      o.ArchivedOn = info.ArchivedOn?.ToUniversalTime();

                      var sameColumn = o.Column.Is(info.Column);
                      o.Column = info.Column;
                      o.Order = info.State != TaskState.Active || info.Column == null ? null :
                          o.Order.HasValue && sameColumn ? o.Order.Value :
                          (maxOrder[info.Column!.ToLite()] = maxOrder.TryGet(info.Column!.ToLite(), -1) + 1);


                      o.Labels.RemoveAll(a => a.JiraLegacyId != null && !info.Labels.Contains(a));
                      o.Labels.AddRange(info.Labels.Where(l => !o.Labels.Contains(l)).ToList());

                      if (GraphExplorer.IsGraphModified(o))
                      {
                          o.Save();

                          return true;
                      }

                      return false;
                      //Sync comments
                  });

            int commentChanges = 0;
            toUpdateDescription.ForEach(n =>
            {
                var t = n.task;
                commentChanges += SyncComments(n.issue, t, comments.TryGetC(t.ToLite()).EmptyIfNull().ToList());
            });

            var tasksByNumber = Database.Query<TaskEntity>().Where(a => a.Project.Is(project)).Select(a => KeyValuePair.Create(a.TaskNumber, a.ToLite())).ToDictionaryEx();

            return taskChanges + commentChanges + attachmentChanges + modified.Count;
        }
    }

    private void SetHierarhyId(ObservableCollection<Node<IInfo>> tree, SqlHierarchyId newParent, Dictionary<SqlHierarchyId, SqlHierarchyId> maxChild)
    {
        var max = maxChild.TryGetS(newParent) ?? SqlHierarchyId.Null;

        foreach (var item in tree)
        {
            if (item.Value is GitLabIssueInfo tti)
            {
                var oldRoute = tti.Route; //For debugging
                if (tti.Route == null ||
                    tti.Route!.Value.GetAncestor(1) != newParent)
                {

                    tti.Route = newParent.GetDescendant(max, SqlHierarchyId.Null);
                    max = tti.Route!.Value;
                }

                SetHierarhyId(item.Children, tti.Route!.Value, maxChild);
            }
            else if (item.Value is CurrentRouteInfo cri)
            {
                var oldRoute = cri.Route; //For debugging
                if (cri.Route.GetAncestor(1) != newParent)
                {
                    var newRoute = newParent.GetDescendant(max, SqlHierarchyId.Null);
                    cri.Route = newRoute;
                    cri.RouteChanged = true;
                    max = newRoute;
                }

                SetHierarhyId(item.Children, cri.Route, maxChild);
            }
        }
    }

    public async Task<List<GitLabIssue>> GetIssues(DateOnly minDate, DateOnly maxDate)
    {
        List<GitLabIssue> result = new List<GitLabIssue>();

        int page = 1;
        while (true)
        {
            var issues = await GetJson<List<GitLabIssue>>($"{baseURL}/api/v4/groups/{this.GroupId}/epics/{this.EpicId}/issues?scope=all&per_page=100&page={page}&updated_after={minDate.AddDays(-1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)}&updated_before={maxDate.AddDays(1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)}");

            if (issues.Count == 0)
                break;

            result.AddRange(issues);

            page++;
        }
        return result;
    }

    public async Task<List<GitLabIssueComment>> GetIssueNotes(string iid)
    {
        var comments = await GetJson<List<GitLabIssueComment>>($"{baseURL}/api/v4/projects/{this.GitLabProject.Id}/issues/{iid}/notes");
        return comments;
    }

    public int SyncComments(GitLabIssue issue, TaskEntity task, List<CommentEntity> current)
    {
        using (HeavyProfiler.Log("SyncComments"))
        {
            var comments = GetIssueNotes(issue.Iid).Result;


            var should = comments.Select(c => new
            {
                CreationDate = c.CreatedAt,
                ModifiedDate = c.UpdatedAt,
                Task = task.ToLite(),
                LegacyId = c.Id!,
                Text = c.Body!,
                User = GetUserById(c.Author!.Id).ToLite(),
            });

            using (OperationLogic.AllowSave<CommentEntity>())
            {
                var commentChanges = Synchronize(
                "SyncComments",
                  newDictionary: should.ToDictionaryEx(n => n.LegacyId),
                  oldDictionary: current.ToDictionaryEx(o => o.LegacyId!.Value),
                  createNew: (k, np) =>
                  {
                      var n = new CommentEntity
                      {
                          CreationDate = (np.CreationDate ?? Clock.Now).ToUniversalTime(),
                          Task = np.Task,
                          LegacyId = np.LegacyId,
                          Text = np.Text,
                          User = np.User
                      }.Save();
                      SafeConsole.WriteColor(ConsoleColor.Green, '.');
                      return true;
                  },
                  removeOld: (k, o) =>
                  {
                      o.Delete();
                      SafeConsole.WriteColor(ConsoleColor.Red, '.');

                      return true;
                  },
                  merge: (k, np, o) =>
                  {
                      if (GraphExplorer.IsGraphModified(o))
                      {
                          o.Save();
                          SafeConsole.WriteColor(ConsoleColor.Yellow, '.');
                          return true;
                      }

                      return false;
                  },
                  changeState: false);

                return commentChanges;
            }
        }
    }
}

#pragma warning disable CS8618 // Das Non-Nullable-Feld ist nicht initialisiert. Deklarieren Sie das Feld ggf. als "Nullable".
internal class GitLabIssueInfo : IInfo
{
    public int TaskNumber { get; set; }
    public GitLabIssue? Issue { get; set; }
    public DateTime? ArchivedOn { get; set; }
    public string Title { get; set; }
    public DateTime? CreationDate { get; set; }
    public string? Description { get; set; }
    public TaskState State { get; set; }
    public Lite<UserEntity>? CreatedBy { get; set; }
    public ColumnEntity? Column { get; set; }
    public List<LabelEntity> Labels { get; set; }

    public SqlHierarchyId? Route {get; set;}

    public override string ToString() => $"GitLabIssueInfo {Route} ({TaskNumber})";
}

public class GitLabIssue
{
    public string Id { get; set; } 
    public string Iid { get; set; }
    public string Title { get; set; }
    public string? Description { get; set; }
    public List<string> Labels { get; set; } = new List<string>();
    public string? State { get; set; }  
    [JsonProperty("issue_type")]
    public string? IssueType{ get; set; }
    [JsonProperty("created_at")]
    public DateTime? CreatedAt { get; set; }
    public GitLabUser? Author { get; set; }
    [JsonProperty("updated_at")]
    public DateTime? UpdatedAt { get; set; }
    [JsonProperty("closed_at")]
    public DateTime? ClosedAt { get; set; }

    public override string ToString() => $"{Iid} {Title}";
}

public class GitLabMember
{ 
    public string? Id { get; set; }
    public string? Name { get; set; }
    [JsonProperty("username")]
    public string UserName { get; set; }
    public string State { get; set; }

    public override string ToString() => $"{Id} {Name}";
}

public class GitLabUser
{
    public int Id { get; set; } 
    [JsonProperty("username")]
    public string UserName { get; set; }
    public string Name { get; set; }    
    public string? Email { get; set; }
 
    public override string ToString() => $"{Id} {Name}";
}

public class GitLabIssueComment
{
    public long Id { get; set; }
    public string? Body { get; set; }
    [JsonProperty("created_at")]
    public DateTime? CreatedAt { get; set; }
    [JsonProperty("updated_at")]
    public DateTime? UpdatedAt { get; set; }
    public GitLabUser? Author { get; set; }

    public override string ToString() => $"{Id} {Body}";
}

public class GitLabLabel
{
    public string? Id { get; set; }
    
    public string? Name { get; set;  }
    
    public string? Color { get; set;  }

    public override string ToString() => $"{Id} {Name}";
}


public class GitLabProject
{
    public string Id { get; set; }

    public string Name { get; set; }

    public override string ToString() => $"{Id} {Name}";
}

