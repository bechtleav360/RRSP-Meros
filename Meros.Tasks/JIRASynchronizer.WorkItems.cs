using Microsoft.SqlServer.Types;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Newtonsoft.Json.Serialization;
using Signum.Authorization;
using System.Collections.ObjectModel;
using System.Globalization;
using System.Net.Http;
using System.Net.Http.Headers;

namespace Meros.Tasks;

public partial class JIRASynchronizer
{
    public int SyncIssues(DateOnly minDate, DateOnly maxDate)
    {
        this.currentSyncState.SetState("SyncIssues...");
        var jiraIssues = GetIssues(minDate, maxDate).Result;

        SyncLables(jiraIssues, this.project);

        var currentLabels = Database.Query<LabelEntity>().Where(l => l.Project.Is(project)).Where(a => a.JiraLegacyId != null).ToDictionaryEx(a => a.JiraLegacyId!);

        var prefix = this.JiraProject.Key + "-";

        var currentColumns = Database.Query<ColumnEntity>().Where(l => l.Project.Is(project)).Where(a => a.JiraLegacyId != null).ToDictionaryEx(a => a.JiraLegacyId!);

        var firstBoard = this.IsBusiness ? Database.Query<BoardEntity>().FirstEx(l => l.Project.Is(project)) : null;

        var should = jiraIssues.Select(ji =>
        {
            if (ji.Fields.Issuetype!.Name != "Epic")
            {
                var state = ji.Fields!.Status!.StatusCategory!.Name switch
                {
                    "Done" or "Resolved" or "Closed" => TaskState.ArchivedDone,
                    "Rejected" or "Cancelled"  => TaskState.ArchivedDiscarded,
                    _ => TaskState.Active,
                };

                var column = state != TaskState.Active ? null :
                ji.Fields!.Status == null ? GetEternity() :
                !this.IsBusiness ? currentColumns.GetOrThrow(this.project.Mixin<ProjectTaskMixin>().ProjectPrefix + ji.Fields!.Status!.Id) :
                currentColumns.GetOrCreate(this.project.Mixin<ProjectTaskMixin>().ProjectPrefix + ji.Fields!.Status!.Id, key =>
                {
                    using (OperationLogic.AllowSave<ColumnEntity>())
                    using (OperationLogic.AllowSave<BoardEntity>())
                    {
                        var result = new ColumnEntity
                        {
                            Project = project.ToLite(),
                            Name = ji.Fields!.Status.Name!,
                            JiraLegacyId = key
                        }.Save();

                        firstBoard!.Columns.Add(result.ToLite());
                        firstBoard.Save();
                        return result;
                    }
                });

                return new JiraIssueInfo
                {
                    TaskNumber = int.Parse(ji.Key.After(prefix)),
                    Issue = ji,
                    ArchivedOn = ji.Fields!.Status != null && ji.Fields!.Status.StatusCategory!.Name == "Done" ? ji.Fields!.Statuscategorychangedate : (DateTime?)null,
                    Title = ji.Fields!.Summary,
                    CreationDate = (DateTime?)ji.Fields.Created,
                    Description = ji.Fields.Description,
                    State = state,
                    CreatedBy = GetOrImportUser(ji.Fields!.Creator!).ToLite(),
                    Column = column,
                    Labels = ji.Fields.Labels.Select(lab => currentLabels.GetOrThrow(lab)).ToList().PreAnd(currentLabels.GetOrThrow(ji.Fields.Issuetype!.Id)).ToList(),
                    ParentTaskNumber =
                    ji.Fields.Parent != null ? int.Parse(ji.Fields.Parent.Key.After(prefix)) :
                    ji.Fields.Customfield_10014 != null ? int.Parse(ji.Fields.Customfield_10014.After(prefix)) :
                    (int?)null,
                };
            }
            else if (ji.Fields.Issuetype.Name == "Epic")
            {
                return new JiraIssueInfo
                {
                    TaskNumber = int.Parse(ji.Key.After(prefix)),
                    Issue = (JiraIssue?)null,
                    ArchivedOn = (DateTime?)null,
                    Title = ji.Fields.Summary!,
                    Description = ji.Fields.Description,
                    CreationDate = (DateTime?)null,
                    State = TaskState.Active,
                    CreatedBy = null,
                    Column = GetEternity(),
                    Labels = new List<LabelEntity> { currentLabels.GetOrThrow("0") },
                    ParentTaskNumber = null,
                };
                //return null;
            }
            else
                throw new UnexpectedValueException(ji);
        }).NotNull().ToList();

        var taskIds = jiraIssues.Select(a => int.Parse(a.Key.After(prefix))).ToList();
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
            if (t is JiraIssueInfo iinf)
            {
                if (iinf.ParentTaskNumber == null)
                    return null;

                var result = (IInfo?)shouldDic.TryGetC(iinf.ParentTaskNumber!.Value) ??
                            (IInfo?)routeInfoByTaskNumber.TryGetC(iinf.ParentTaskNumber.Value);

                if (result == null)
                {
                    iinf.ParentTaskNumber = null; //Reference to another project
                }

                return result;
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

        Dictionary<Lite<TaskEntity>, Dictionary<string, AttachmentEntity>> allAttachments = Database.Query<AttachmentEntity>().Where(a => a.Task.Entity.Project.Is(project) && a.JiraLegacyId != null)
            .AgGroupToDictionary(a => a.Task, gr => gr.ToDictionary(a => a.JiraLegacyId!));

        List<(TaskEntity task, JiraIssue issue)> toUpdateDescription = new List<(TaskEntity task, JiraIssue issue)>();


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
                          var attachments = new Dictionary<string, AttachmentEntity>();
                          allAttachments.Add(n.ToLite(), attachments);

                          attachmentChanges += SyncAttachments(info.Issue, n.ToLite(), attachments);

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
                      if (info.Issue != null)
                          attachmentChanges += SyncAttachments(info.Issue, o.ToLite(), allAttachments.GetOrCreate(o.ToLite()));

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


            var allAttachmentsByID = allAttachments.SelectMany(a => a.Value).ToDictionaryEx();


            int commentChanges = 0;
            toUpdateDescription.ForEach(n =>
            {
                var t = n.task;
                var desc = ReplaceImageTags(t.Description, allAttachmentsByID, n.task.ToLite());
                if (n.task.Description != desc)
                {
                    t.Description = desc;
                    t.Save();
                }

                commentChanges += SyncComments(n.issue, t, allAttachmentsByID, comments.TryGetC(t.ToLite()).EmptyIfNull().ToList());
            });

            var tasksByNumber = Database.Query<TaskEntity>().Where(a => a.Project.Is(project)).Select(a => KeyValuePair.Create(a.TaskNumber, a.ToLite())).ToDictionaryEx();

            var shouldRelationships = should.Where(a => a.ParentTaskNumber != null).Select(a => new TaskRelationshipEntity { FromTask = tasksByNumber.GetOrThrow(a.TaskNumber), ToTask = tasksByNumber.GetOrThrow(a.ParentTaskNumber!.Value) });
            var currentRelationships = Database.Query<TaskRelationshipEntity>().Where(a => a.FromTask.Entity.Project.Is(project) && a.ToTask.Entity.Project.Is(project) && (a.Type == TaskRelationshipType.Parent || a.Type == TaskRelationshipType.Next || a.Type == TaskRelationshipType.Previous))
                .Select(tr => new { tr, tr.FromTask.Entity.TaskNumber })
                .ToList()
                .Where(a => shouldDic.ContainsKey(a.TaskNumber))
                .Select(a => a.tr)
                .ToList();

            var newRelationships = new List<TaskRelationshipEntity>();
            var taskRelationshipChanges = Synchronize(
                  "SyncTaskRelationships",
                  newDictionary: shouldRelationships.ToDictionaryEx(n => new { n.FromTask, n.ToTask}),
                  oldDictionary: currentRelationships.ToDictionaryEx(o => new { o.FromTask, o.ToTask}),
                  createNew: (k, n) =>
                  {
                      newRelationships.Add(n);
                      newRelationships.Add(new TaskRelationshipEntity { FromTask = n.ToTask, ToTask = n.FromTask, Type = TaskRelationshipType.Child });
                      return true;
                  },
                  removeOld: (k, o) =>
                  {
                      if (o.Type == TaskRelationshipType.Parent)
                      {
                          o.Delete();
                          Database.Query<TaskRelationshipEntity>().Where(a => a.FromTask.Is(o.ToTask) && a.ToTask.Is(o.FromTask)).UnsafeDelete();
                          SafeConsole.WriteColor(ConsoleColor.Red, '.');
                          return true;
                      }
                      return false;
                  },
                  merge: (k, n, o) =>
                  {
                      if (n.Type != o.Type)
                      {
                          o.Delete();
                          Database.Query<TaskRelationshipEntity>().Where(a => a.FromTask.Is(o.ToTask) && a.ToTask.Is(o.FromTask)).UnsafeDelete();

                          newRelationships.Add(n);
                          newRelationships.Add(new TaskRelationshipEntity { FromTask = n.ToTask, ToTask = n.FromTask, Type = TaskRelationshipType.Child });

                          return true;
                      }
                      return false;
                  });

            BulkInserter.BulkInsert(newRelationships);

            return taskChanges + taskRelationshipChanges + commentChanges + attachmentChanges + modified.Count;
        }
    }

    private void SetHierarhyId(ObservableCollection<Node<IInfo>> tree, SqlHierarchyId newParent, Dictionary<SqlHierarchyId, SqlHierarchyId> maxChild)
    {
        var max = maxChild.TryGetS(newParent) ?? SqlHierarchyId.Null;

        foreach (var item in tree)
        {
            if (item.Value is JiraIssueInfo tti)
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

    public async Task<List<JiraIssue>> GetIssues(DateOnly minDate, DateOnly maxDate)
    {
        List<JiraIssue> result = new List<JiraIssue>();

        int totalIssues = 0;
        int readIssues = -1;

        JiraIssueList issueList;

        while (totalIssues >= readIssues)
        {
            issueList = await GetJson<JiraIssueList>(baseURL + "/rest/api/2/search?jql=project='" + this.project.Mixin<ProjectTaskMixin>().SyncIntegration!.ProjectName
                + "' and updated >= " + minDate.AddDays(-1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) 
                + " and updated <= " + maxDate.AddDays(1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) + "&startAt=" + readIssues + "&maxResults=100&fields=*all");

            result.AddRange(issueList.Issues);

            readIssues += 100;

            totalIssues = issueList.Total;
        }

        result = result.Distinct(ji => ji.Key).ToList();
       

        return result;
    }

    public async Task<List<JiraSyncedIssue>> GetSyncedIssues(DateOnly minDate, DateOnly maxDate)
    {
        List<JiraSyncedIssue> result = new List<JiraSyncedIssue>();

        int totalIssues = 0;
        int readIssues = -1;

        JiraSyncedIssueList issueList;

        while (totalIssues >= readIssues)
        {
            issueList = await GetJson<JiraSyncedIssueList>(baseURL + "/rest/api/2/search?jql=project='" + this.project.Mixin<ProjectTaskMixin>().SyncIntegration!.ProjectName
                + "' and updated >= " + minDate.AddDays(-1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)
                + " and updated <= " + maxDate.AddDays(1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) + "&startAt=" + readIssues + "&maxResults=100&fields=*all");

            result.AddRange(issueList.Issues);

            readIssues += 100;

            totalIssues = issueList.Total;
        }

        result = result.Distinct(ji => ji.Key).ToList();


        return result;
    }

    public JiraProject? GetProject(string name)
    {
        List<JiraProject> projectList = GetJson<List<JiraProject>>(baseURL + "/rest/api/2/project").Result;
        var JiraProject = projectList.SingleEx(p => p.Name == this.project.Mixin<ProjectTaskMixin>().SyncIntegration!.ProjectName);
        return JiraProject;
    }

    public async Task<string> CreateIssue(JiraSyncedIssue issue)
    {
        var url = baseURL + "/rest/api/2/issue";
        var jsonSettings = new JsonSerializerSettings
        {
            ContractResolver = new ShouldSerializeContractResolver()
        };

        var content = new StringContent(JsonConvert.SerializeObject(issue, jsonSettings), Encoding.UTF8, "application/json");

        var response = await client.PostAsync(url, content);
        if (!response.IsSuccessStatusCode)
        {
            var errorResponse = await response.Content.ReadAsStringAsync();
            var jiraErrorResponse = JsonConvert.DeserializeObject<JiraErrorResponse>(errorResponse);
            throw new Exception($"Error creating issue: {response.StatusCode}, {jiraErrorResponse}");
        }

        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadAsStringAsync();
        var createdIssue = JsonConvert.DeserializeObject<CreatedJiraIssue>(json);
        return createdIssue.Key;
    }

    public async Task UpdateIssue(JiraSyncedIssue issue)
    {
        var url = baseURL + $"/rest/api/2/issue/{issue.Key}";
        var content = new StringContent(JsonConvert.SerializeObject(issue), Encoding.UTF8, "application/json");

        var response = await client.PutAsync(url, content);
        if (!response.IsSuccessStatusCode)
        {
            var errorResponse = await response.Content.ReadAsStringAsync();
            var jiraErrorResponse = JsonConvert.DeserializeObject<JiraErrorResponse>(errorResponse);
            throw new Exception($"Error updating issue: {response.StatusCode}, {jiraErrorResponse}");
        }
    }

    public async Task RankIssues(string issueToRank, string? rankBeforeIssue, string? rankAfterIssue)
    {
        var payload = new JObject
        {
            ["issues"] = new JArray(issueToRank),
            ["rankBeforeIssue"] = rankBeforeIssue,
            ["rankAfterIssue"] = rankAfterIssue
        };

        var content = new StringContent(payload.ToString(), Encoding.UTF8, "application/json");
        var response = await client.PutAsync(baseURL + "/rest/agile/1.0/issue/rank", content);

        if (!response.IsSuccessStatusCode)
        {
            var responseContent = await response.Content.ReadAsStringAsync();
            throw new Exception($"Error ranking issue: {response.StatusCode}, {responseContent}");
        }
    }

    public async Task DeleteIssue(string issueKey)
    {

        var response = await client.DeleteAsync(baseURL + $"/rest/api/2/issue/{issueKey}");

        if (!response.IsSuccessStatusCode)
        {
            var responseContent = await response.Content.ReadAsStringAsync();
            throw new Exception($"Error deleting issue: {response.StatusCode}, {responseContent}");
        }
    }

    public int SyncComments(JiraIssue issue, TaskEntity task, Dictionary<string, AttachmentEntity> allAttachmentsById, List<CommentEntity> current)
    {
        using (HeavyProfiler.Log("SyncComments"))
        {
            if (issue.Fields!.Comment == null)
                issue.Fields!.Comment = new JiraIssueCommentList();

            var should = issue.Fields!.Comment!.Comments.Select(c => new
            {
                CreationDate = c.Created,
                ModifiedDate = c.Updated,
                Task = task.ToLite(),
                LegacyId = c.Id!,
                Text = c.Body!,
                User = GetOrImportUser(c.Author!).ToLite(),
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
                          CreationDate = np.CreationDate.ToUniversalTime(),
                          Task = np.Task,
                          LegacyId = np.LegacyId,
                          Text = np.Text,
                          User = np.User
                      }.Save();
                      n.Text = ReplaceImageTags(n.Text, allAttachmentsById, n.Task);
                      n.Save();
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
                      o.Text = ReplaceImageTags(np.Text, allAttachmentsById, np.Task);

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

    ColumnEntity? eternity;
    ColumnEntity GetEternity()
    {
        if (eternity != null)
            return eternity;

        eternity = Database.Query<ColumnEntity>().SingleOrDefault(c => c.Name == "Eternity" && c.Project.Is(project));

        if (eternity == null)
        {
            using (OperationLogic.AllowSave<ColumnEntity>())
                eternity = new ColumnEntity { Name = "Eternity", Project = project.ToLite(), JiraLegacyId = project.Mixin<ProjectTaskMixin>().ProjectPrefix + "Eternity" }.Save();
        }

        return eternity;
    }
}

public class ShouldSerializeContractResolver : DefaultContractResolver
{
    protected override JsonProperty CreateProperty(MemberInfo member, MemberSerialization memberSerialization)
    {
        var property = base.CreateProperty(member, memberSerialization);

        if (property.PropertyName == "Updated")
        {
            property.ShouldSerialize = instance => false;
        }

        return property;
    }
}

#pragma warning disable CS8618 // Das Non-Nullable-Feld ist nicht initialisiert. Deklarieren Sie das Feld ggf. als "Nullable".
internal class JiraIssueInfo : IInfo
{
    public int TaskNumber { get; set; }
    public JiraIssue? Issue { get; set; }
    public DateTime? ArchivedOn { get; set; }
    public string Title { get; set; }
    public DateTime? CreationDate { get; set; }
    public string? Description { get; set; }
    public TaskState State { get; set; }
    public Lite<UserEntity>? CreatedBy { get; set; }
    public ColumnEntity? Column { get; set; }
    public List<LabelEntity> Labels { get; set; }
    public int? ParentTaskNumber { get; set; }

    public SqlHierarchyId? Route {get; set;}

    public override string ToString() => $"JiraIssueInfo {Route} ({TaskNumber} {ParentTaskNumber})";
}

public class JiraIssueList
{
    public int Total { get; set; }
    public List<JiraIssue> Issues { get; set; } = new List<JiraIssue>();
}

public class JiraIssue
{
    public string Id { get; set; } = null!;

    public string Key { set; get; } = null!;

    public JiraIssueFields Fields { get; set; } = null!;

    public override string ToString() => $"{Id} {Key}";
}

public class JiraIssueFields
{
    public string Summary { get; set; } = null!;

    public string? Description { get; set; }

    public JiraAuthor? Creator { get; set; }

    public List<string> Labels { get; set; } = new List<string>();

    public JiraIssueStatus? Status { get; set; }

    public JiraIssueType? Issuetype { get; set; }

    public JiraIssueCommentList? Comment { get; set; }

    public JiraSprint? Sprint { get; set; }

    public DateTime Created { get; set; }

    public DateTime Updated { get; set; }

    public DateTime Statuscategorychangedate { get; set; }

    public List<JiraAttachment> Attachment { get; set; } = new List<JiraAttachment>();

    public JiraProject? Project { get; set; }

    public List<JiraSubtask>? Subtasks {get; set; }

    public JiraParent? Parent { get; set; } 

    public JiraEpic? Epic { get; set; }

    public string? Customfield_10014 { get; set; }

    public override string ToString() => Summary;
}
  

public class JiraSubtask
{
    public string Id { get; set; }

    public string Key { get; set; }
}


public class JiraParent
{
    public string Id { get; set; }

    public string Key { get; set; }
}


public class JiraIssueType
{
    public string Id { get; set; }

    public string Name { get; set; }

    public string? Description { get; set; }

    public override string ToString() => $"{Id} {Name}";
}

public class JiraIssueStatus
{
    public string? Id { get; set; }

    public string? Name { get; set; }

    public JiraStatusCategory? StatusCategory { get; set; }

    public override string ToString() => $"{Id} {Name}";
}


public class JiraStatusCategory
{
    public string? Id { get; set; }

    public string? Key { get; set; }

    public string? Name { get; set; }

    public override string ToString() => $"{Id} {Name}";
}


   
public class JiraEpic 
{
    public string Id { get; set; } = null!;
    public string Key { get; set; } = null!;

    public string? Name { get; set; }

    public string? Summary { get; set; }

    public bool? Done { get; set; }


    public override string ToString() => $"{Id} {Name}";
}


public class JiraAuthor
{ 
    public string? DisplayName { get; set; }

    public string? EmailAddress { get; set; }

    public string? AccountId { get; set; }

    public override string ToString() => $"{AccountId} {DisplayName}";
}


public class JiraIssueComment
{
    public int Id { get; set; }

    public string? Body { get; set; }

    public DateTime Created { get; set; }

    public DateTime Updated { get; set; }

    public JiraAuthor? Author { get; set; }

    public JiraAuthor? UpdateAuthor { get; set; }

    public override string ToString() => $"{Id} {Body}";
}


public class JiraIssueCommentList
{
    public List<JiraIssueComment> Comments { get; set; } = new List<JiraIssueComment>();
}


public class JiraSprint
{
    public string? Id { get; set; }
    
    public string? OriginalBoardId { get; set;  }

    public override string ToString() => $"{Id} {OriginalBoardId}";
}


public class JiraProject
{
    public string Id { get; set; }

    public string Name { get; set; }

    public string Key { get; set; }

    public string ProjectTypeKey { get; set; }

    public override string ToString() => $"{Id} {Key} {Name}";
}

public class JiraErrorResponse
{
    [JsonProperty("errorMessages")]
    public List<string> ErrorMessages { get; set; }

    [JsonProperty("errors")]
    public Dictionary<string, string> Errors { get; set; }
}

public class JiraSyncedIssueList
{
    public int Total { get; set; }
    public List<JiraSyncedIssue> Issues { get; set; } = new List<JiraSyncedIssue>();
}

public class CreatedJiraIssue
{
    public string Id { get; set; } = null!;

    public string Key { set; get; } = null!;

    public override string ToString() => $"{Id} {Key}";
}

public class JiraSyncedIssue
{
    [JsonProperty("key")]
    public string? Key { get; set; }

    [JsonProperty("fields")]
    public JiraSyncedIssueFields Fields { get; set; }
}

public class JiraSyncedIssueFields
{
    [JsonProperty("project")]
    public JiraSyncedProject Project { get; set; }

    [JsonProperty("summary")]
    public string Summary { get; set; }

    [JsonProperty("description")]
    public string Description { get; set; }

    [JsonProperty("issuetype")]
    public JiraSyncedIssueType IssueType { get; set; }

    [JsonProperty("parent")]
    public JiraSyncedParent? Parent { get; set; }

    [JsonProperty("customfield_10165")]
    public string? WPId { get; set; }

    [JsonProperty("customfield_10166")]
    public JiraSyncedOption? IsWorkPackage { get; set; }

    [JsonProperty("customfield_10167")]
    public string? Purpose { get; set; }

    [JsonProperty("customfield_10168")]
    public decimal? Progress { get; set; }

    [JsonProperty("customfield_10169")]
    public DateOnly? StartDate { get; set; }

    [JsonProperty("customfield_10170")]
    public DateOnly? EndDate { get; set; }

    [JsonProperty("updated")]
    [JsonIgnore]
    public DateTime? Updated { get; set; }
}

public class JiraSyncedProject
{
    [JsonProperty("id")]
    public string Id { get; set; }
}

public class JiraSyncedIssueType
{
    [JsonProperty("name")]
    public string Name { get; set; }
}

public class JiraSyncedParent
{
    [JsonProperty("key")]
    public string Key { get; set; }
}

public class JiraSyncedOption
{
    [JsonProperty("value")]
    public string Value { get; set; }
}
