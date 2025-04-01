using Microsoft.SqlServer.Types;
using Microsoft.TeamFoundation.Core.WebApi;
using Microsoft.TeamFoundation.Core.WebApi.Types;
using Microsoft.TeamFoundation.Work.WebApi;
using Microsoft.TeamFoundation.WorkItemTracking.WebApi;
using Microsoft.TeamFoundation.WorkItemTracking.WebApi.Models;
using Microsoft.VisualStudio.Services.WebApi;
using Signum.Authorization;
using Signum.Files;
using System.Collections.ObjectModel;
using System.Diagnostics.CodeAnalysis;
using System.Globalization;
using System.Text.RegularExpressions;

namespace Meros.Tasks;

public partial class TFSSynchronizer
{
    public List<WorkItem> GetAllWorkItems(DateOnly minDate, DateOnly maxDate)
    {
        WorkItemTrackingHttpClient client = connection!.GetClient<WorkItemTrackingHttpClient>(this.currentSyncState.CancellationToken);

        Wiql wiql = new Wiql()
        {
            Query = "SELECT [State], [Title], [Tags] " +
                    "FROM WorkItems " +
                    "WHERE [System.TeamProject] = '" + project.Mixin<ProjectTaskMixin>().SyncIntegration!.ProjectName + "' " +
                    $"AND [System.ChangedDate] >= '{minDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)}' " +
                    $"AND [System.ChangedDate] <= '{maxDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)}' " +
            "ORDER BY [State] Asc, [Changed Date] Desc"
        };

        var queryResult = CallService("QueryByWiqlAsync", () => client.QueryByWiqlAsync(wiql));

        if (!queryResult.WorkItems.Any())
            return new List<WorkItem>();

        var groups = queryResult.WorkItems.Select(wi => wi.Id).Chunk(200).ToList();
        int pos = 0;
        var lastAction = this.currentSyncState.LastAction;
        List<WorkItem> workItems = new List<WorkItem>();
        foreach (var gr in groups)
        {
            this.currentSyncState.SetState("GetWorkItemsAsync", pos++, groups.Count);
            workItems.AddRange(CallService("GetWorkItemsAsync", () => client.GetWorkItemsAsync(gr, null, queryResult.AsOf, WorkItemExpand.All)));
        }
        this.currentSyncState.SetState(lastAction);
        return workItems;
    }

    private static TaskState GetTaskStateByState(string? state)
    {
        return achievedDoneStates.Contains(state!) ? TaskState.ArchivedDone :
                               achievedUndoneStates.Contains(state!) ? TaskState.ArchivedDiscarded :
                               TaskState.Active;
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
                eternity = new ColumnEntity { Name = "Eternity", Project = project.ToLite(), TfsLegacyId = Guid.NewGuid() }.Save();
        }

        return eternity;
    }

    private int SyncWorkItems(DateOnly minDate, DateOnly maxDate)
    {

        var proj = this.GetTeamProject();
        this.currentSyncState.SetState("SyncWorkItems...");
        List<TaskEntity> newTaskList = new List<TaskEntity>();

        var workItems = GetAllWorkItems(minDate, maxDate);

        var columns = (from b in Database.Query<BoardEntity>()
                       where b.Project.Is(project)
                       from c in b.Columns
                       select new { b.Name, col = c.Entity })
                       .AgGroupToDictionary(a =>a.Name.Before(" / "), gr => gr.GroupToDictionary(a => a.col.Name, a => a.col));

        var teamNames = columns.Keys.ToList();
        var distinctAreas = workItems.Select(wi => (string)wi.Fields["System.AreaPath"]).Distinct().ToList();


        TeamHttpClient teamClient = connection.GetClient<TeamHttpClient>(this.currentSyncState.CancellationToken);

        var teams = CallService("GetTeamsAsync", () => teamClient.GetTeamsAsync(proj.Id.ToString()));

        WorkHttpClient workClient = connection!.GetClient<WorkHttpClient>(this.currentSyncState.CancellationToken);
        var teamToArea = teams.ToDictionary(t => t.Name, t =>
        {
            TeamFieldValues fieldValues = CallService("GetTeamFieldValues", () => workClient.GetTeamFieldValuesAsync(new TeamContext(proj.Id, t.Id)));

            if (fieldValues.Field.ReferenceName != "System.AreaPath")
                throw new UnexpectedValueException(fieldValues.Field.ReferenceName);

            return fieldValues.Values.Select(a=>a.Value).ToList();
        });

        List<string> errors = new();

        var areaToTeam = teamToArea.SelectMany(kvp => kvp.Value.Select(area =>  new { Area = area, Team = kvp.Key })).AgGroupToDictionary(a => a.Area, gr =>
        {
            if (gr.Count() == 1)
                return gr.Single().Team;

            errors.Add($"* Area '{gr.Key}' is associated with {gr.Count()} teams ({gr.CommaAnd(a => $"'{a.Team}'")}).");

            return null!;
          
        });

        if (errors.Any())
        {
            var sync = this.project.Mixin<ProjectTaskMixin>().SyncIntegration!;

            throw new InvalidOperationException("There are some Areas associated with many Teams:\n" +
                errors.ToString("\n") +
              $"\nDue to limitations in the TFS API this makes ambiguous to determine the Column (associated with the Team) for the Work Item (associated with the Area)." +
              $"\nPlease ensure that the Area is only used in one Team ({ sync.Url}/{Uri.EscapeDataString(sync.ProjectName)} -> Project Settings -> Teams Configuration -> Areas Tab for each Team in the Title breadcrumb"); ;
        }



        // var areaToTeam = distinctAreas.ToDictionary(a => a, a =>
        //{
        //    var team = teamNames.SingleOrDefault(tn => a.TryAfter("\\") == tn) ??
        //     teamNames.SingleEx(tn => a != null && a == tn.TryBefore(" Team"));

        //    teamNames.Remove(team);

        //    return team;
        //});

        var allLabels = Database.Query<LabelEntity>().Where(a => a.Project.Is(project)).ToList();
        var simpleLabels = allLabels.Where(a => a.Type is not { Kind: LabelKind.Iteration or LabelKind.TaskType or LabelKind.Team }).AgGroupToDictionary(a => a.Name, gr => gr.MinBy(a => a.State)!);
        var typeLabels = allLabels.Where(a => a.Type?.Kind != null).AgGroupToDictionary(a => a.Type!.Kind!.Value, gr => gr.AgGroupToDictionary(a => a.Name, gr => gr.MinBy(a => a.State)!));

        var iterType = Database.Query<LabelTypeEntity>().SingleEx(a => a.Kind == LabelKind.Iteration);

        var dics = workItems.SelectMany(a => a.Fields.Keys).GroupCount();

        var descFields = new[]
        {
            "System.Description",
            "Microsoft.VSTS.TCM.SystemInfo",
            "Microsoft.VSTS.TCM.ReproSteps",
            "Microsoft.VSTS.Common.AcceptanceCriteria",
        };


        ColumnEntity GetColumn(string rawAreaName, string boardColumn, string workItemType)
        {
            var team = areaToTeam!.TryGetC(rawAreaName);

            if (team == null)
            {
                team = areaToTeam.OrderByDescending(a => a.Key.Length).FirstOrDefault(a => rawAreaName.StartsWith(a.Key + "\\")).Value;
                if (team == null)
                    throw new InvalidOperationException($"Unable to find any Team for the Area {rawAreaName}");
            }

            return columns.GetOrThrow(team).GetOrThrow(boardColumn).Where(c => c.LegacyWorkItemType != null && c.LegacyWorkItemType.Split(",").Any(wit => wit.Trim() == workItemType)).SingleEx();
        }

        var should = workItems.Select(workItem =>
        {
            List<LabelEntity> labels = new List<LabelEntity>();
            var state = GetTaskStateByState((string)workItem.Fields["System.State"]);

            var description = descFields.Select(fld =>
            {
                if (!workItem.Fields.ContainsKey(fld) || !((string)workItem.Fields[fld]).HasText())
                    return null;

                var title = (
                    fld == "Microsoft.VSTS.TCM.SystemInfo" ? "<h3>System Info</h3>\n\n" :
                    fld == "Microsoft.VSTS.TCM.ReproSteps" ? "<h3>Steps to Reproduce</h3>\n\n" :
                    fld == "Microsoft.VSTS.Common.AcceptanceCriteria" ? "<h3>Acceptance Criteria</h3>\n\n" : null
                    );

                return title + workItem.Fields[fld];

            }).NotNull().ToString("\n<br/>\n").DefaultText(null);

            var boardColumn = workItem.Fields.ContainsKey("System.BoardColumn") ? (string)workItem.Fields["System.BoardColumn"] : null;
            var workItemType = (string)workItem.Fields["System.WorkItemType"];
            if (workItem.Fields.ContainsKey("System.Tags"))
            {
                labels = workItem.Fields["System.Tags"].ToString()!.SplitNoEmpty("; ").ToList()
                .Select(t => simpleLabels.GetOrThrow(t.Trim())).ToList();
            }

            var iterationName = (string)workItem.Fields["System.IterationPath"];

            if (iterationName != null)
                labels.Add(typeLabels.GetOrCreate(LabelKind.Iteration).GetOrThrow(iterationName));

            var rawAreaName = (string)workItem.Fields["System.AreaPath"];

            labels.Add(typeLabels.GetOrThrow(LabelKind.Team).GetOrThrow(rawAreaName));

            labels.Add(typeLabels.GetOrThrow(LabelKind.TaskType).GetOrThrow(workItemType));

            var identityRef = (IdentityRef)workItem.Fields["System.CreatedBy"];

            

            return new TFSTaskInfo
            {
                ModifiedDate = ((DateTime)workItem.Fields["System.ChangedDate"]),
                WorkItem = workItem,

                TaskNumber = workItem.Id!.Value,
                ArchivedOn = state == TaskState.Active ? (DateTime?)null :
                    (workItem.Fields.TryGetValue("Microsoft.VSTS.Common.ClosedDate", out var closedDate) ? (DateTime)closedDate :
                    workItem.Fields.TryGetValue("Microsoft.VSTS.Common.StateChangeDate", out var stateChangedDate) ? (DateTime)stateChangedDate :
                    (DateTime)workItem.Fields["System.ChangedDate"]),
                Title = Regex.Replace((string)workItem.Fields["System.Title"], @"\s+", " ").Trim(),
                CreationDate = ((DateTime)workItem.Fields["System.CreatedDate"]),
                CreatedBy = this.GetOrImportUser(identityRef).ToLite(),
                Description = description,
                State = state,
                Column = state != TaskState.Active ? null :
                    boardColumn != null ? GetColumn(rawAreaName, boardColumn, workItemType) :
                    GetEternity(),
                Labels = labels.ToList(),
                Effort = workItem.Fields.TryGetValue("Microsoft.VSTS.Scheduling.Effort", out var effort) ? (int?)(double?)effort : null,
                ParentTaskNumber = workItem.Fields.TryGetValue("System.Parent", out var parent) ? (int?)(long?)parent : null,
            };
        }).ToList();

        var routeInfoByTaskNumber = Database.Query<TaskEntity>().Where(a => a.Project.Is(this.project)).Select(a => new CurrentRouteInfo { Lite = a.ToLite(), TaskNumber = a.TaskNumber, Route = a.Route }).ToDictionaryEx(a => a.TaskNumber);
        var routeInfoByRoute = routeInfoByTaskNumber.Values.ToDictionaryEx(a => a.Route);
        should.ForEach(t =>
        {
            var cri = routeInfoByTaskNumber.TryGetC(t.TaskNumber);
            if (cri != null)
                t.Route = cri.Route; //Temp, maybe wrong
        });

        var shouldDic = should.ToDictionaryEx(a => a.TaskNumber);

        var maxChild = routeInfoByTaskNumber.Values.Select(a => a.Route).AgGroupToDictionary(a => a.GetAncestor(1), gr => gr.Max());


        var allNodes = routeInfoByTaskNumber.Values.ToDictionary(a => a.TaskNumber, a => (IInfo)a);
        allNodes.SetRange(shouldDic.Values.ToDictionary(a => a.TaskNumber, a => (IInfo)a));

        var trees = TreeHelper.ToTreeC(allNodes.Values, t =>
        {
            if (t is TFSTaskInfo tti)
            {
                if (tti.ParentTaskNumber == null)
                    return null;

                var result = (IInfo?)shouldDic.TryGetC(tti.ParentTaskNumber!.Value) ??
                            (IInfo?)routeInfoByTaskNumber.TryGetC(tti.ParentTaskNumber.Value);

                if (result == null)
                {
                    tti.ParentTaskNumber = null; //Reference to another project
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

        var taskIds = workItems.Select(a => a.Id!.Value).ToList();
        var tasks = taskIds.Count > 200 ? Database.Query<TaskEntity>().Where(t => t.Project.Is(project)).ToList() :
            Database.Query<TaskEntity>().Where(t => t.Project.Is(project) && taskIds.Contains(t.TaskNumber)).ToList();

        var commentsDic = taskIds.Count > 200 ? Database.Query<CommentEntity>().Where(c => c.Task.Entity.Project.Is(project)).GroupToDictionary(a => a.Task) :
            Database.Query<CommentEntity>().Where(c => c.Task.Entity.Project.Is(project) && taskIds.Contains(c.Task.Entity.TaskNumber)).GroupToDictionary(a => a.Task);

        var attachmentsDic = taskIds.Count > 200 ? Database.Query<AttachmentEntity>().Where(c => c.Task.Entity.Project.Is(project)).GroupToDictionary(a => a.Task) :
            Database.Query<AttachmentEntity>().Where(c => c.Task.Entity.Project.Is(project) && taskIds.Contains(c.Task.Entity.TaskNumber)).GroupToDictionary(a => a.Task);

        var maxOrder = Database.Query<TaskEntity>().Where(t => t.Project.Is(project))
            .Where(a => a.Column != null)
            .GroupBy(a => a.Column!)
            .Select(gr => KeyValuePair.Create(gr.Key.ToLite(), gr.Max(a => a.Order)))
            .ToDictionary();

        using (OperationLogic.AllowSave<TaskEntity>())
        {

            var currentDictionary = tasks.ToDictionaryEx(o => o.TaskNumber);
            var shouldDictionary = should.ToDictionaryEx(o => o.TaskNumber);

            var newTasks = shouldDictionary.Keys.Where(k => !currentDictionary.ContainsKey(k));

            if (newTasks.Any())
            {
                var inOtherProjects = newTasks.Chunk(200)
                    .SelectMany(ch => Database.Query<TaskEntity>()
                        .Where(t => 
                        t.Project.Entity.Mixin<ProjectTaskMixin>().SyncIntegration!.SynchronizationType == ProjectSynchronizationType.TFS && 
                        t.Project.Entity.Mixin<ProjectTaskMixin>().SyncIntegration!.Url == this.project.Mixin<ProjectTaskMixin>().SyncIntegration!.Url && 
                        ch.Contains(t.TaskNumber))
                        .Select(t => new { Task = t, Comments = t.Comments().ToList(), Attachments = t.Attachments().ToList() })
                        .ToList()
                    ).ToList();
                currentDictionary.AddRange(inOtherProjects.ToDictionaryEx(a => a.Task.TaskNumber, a=>a.Task));
                commentsDic.AddRange(inOtherProjects.ToDictionaryEx(a => a.Task.ToLite(), a => a.Comments));
                attachmentsDic.AddRange(inOtherProjects.ToDictionaryEx(a => a.Task.ToLite(), a => a.Attachments));
            }

            int attachmentChanges = 0;
            int commentChanges  = 0;
            int taskChanges = Synchronize(
                  "SyncWorkItems",
                  newDictionary: shouldDictionary,
                  oldDictionary: currentDictionary,
                  createNew: (k, pn) =>
                  {
                      var n = new TaskEntity
                      {
                          ArchivedOn = pn.ArchivedOn,
                          Title = pn.Title,
                          Project = this.project.ToLite(),
                          ProjectPrefix = this.project.Mixin<ProjectTaskMixin>().ProjectPrefix,
                          TaskNumber = pn.TaskNumber,
                          CreationDate = pn.CreationDate,
                          CreatedBy = pn.CreatedBy,
                          Description = pn.Description,
                          State = pn.State,
                          Column = pn.Column,
                          Order = pn.State == TaskState.Active ? (maxOrder[pn.Column!.ToLite()] = maxOrder.TryGet(pn.Column!.ToLite(), -1) + 1) : null,
                          Labels = pn.Labels.ToMList(),
                          Route = pn.Route!.Value,
                          Effort = pn.Effort,
                      };

                      n.Save();

                      var attachments = new Dictionary<Guid, AttachmentEntity>();

                      n.Description = ReplaceImageTags(n.Description, n.ToLite(), null, attachments, pn.ModifiedDate);
                      n.Save();

                      attachmentChanges += SyncAttachments(pn.WorkItem, n.ToLite(), attachments);
                      commentChanges += SyncComments(proj, pn.WorkItem, n, attachments, new List<CommentEntity>());
                      return true;
                  },
                  removeOld: (k, o) =>
                  {
                      //o.Delete();
                      //SafeConsole.WriteColor(ConsoleColor.Red, '.');
                      return false;
                  },
                  merge: (k, tti, o) =>
                  {
                      if (!o.Project.Is(this.project.ToLite()))
                          o.Project = this.project.ToLite();

                      var attachments = attachmentsDic.TryGetC(o.ToLite()).EmptyIfNull().ToDictionary(a => a.TfsLegacyId!.Value);
                      o.Title = tti.Title;
                      o.CreatedBy = tti.CreatedBy;
                      o.CreationDate = tti.CreationDate;
                      var desc = ReplaceImageTags(tti.Description, o.ToLite(), null, attachments, tti.ModifiedDate);
                      if (o.Description != desc)
                          o.Description = desc;
                      o.State = tti.State;
                      o.ArchivedOn = tti.ArchivedOn;
                      o.Route = tti.Route!.Value;
                      o.Effort = tti.Effort;

                      var sameColumn = o.Column.Is(tti.Column);
                      o.Column = tti.Column;
                      o.Order = tti.State != TaskState.Active ? null :
                          o.Order.HasValue && sameColumn ? o.Order.Value :
                          (maxOrder[tti.Column!.ToLite()] = maxOrder.TryGet(tti.Column!.ToLite(), -1) + 1);


                      o.Labels.RemoveAll(a => /*a.TfsLegacyId != null && */!tti.Labels.Contains(a));
                      o.Labels.AddRange(tti.Labels.Where(l => !o.Labels.Contains(l)).ToList());

                      bool changed = GraphExplorer.IsGraphModified(o);
                      if (changed)
                          o.Save();

                      attachmentChanges += SyncAttachments(tti.WorkItem, o.ToLite(), attachments);
                      commentChanges += SyncComments(proj, tti.WorkItem, o, attachments, commentsDic.TryGetC(o.ToLite()).EmptyIfNull().ToList());
                      return changed;
                  });


            var tasksByNumber = Database.Query<TaskEntity>().Where(a => a.Project.Is(project)).Select(a => KeyValuePair.Create(a.TaskNumber, a.ToLite())).ToDictionaryEx();

            var shouldRelationships = should.Where(a => a.ParentTaskNumber != null).Select(a => new TaskRelationshipEntity { FromTask = tasksByNumber.GetOrThrow(a.TaskNumber), ToTask = tasksByNumber.GetOrThrow(a.ParentTaskNumber!.Value) });
            var currentRelationships = Database.Query<TaskRelationshipEntity>().Where(a => a.FromTask.Entity.Project.Is(project) && (a.Type == TaskRelationshipType.Parent || a.Type == TaskRelationshipType.Next || a.Type == TaskRelationshipType.Previous))
                .Select(tr => new { tr, tr.FromTask.Entity.TaskNumber })
                .ToList()
                .Where(a => shouldDic.ContainsKey(a.TaskNumber))
                .Select(a => a.tr)
                .ToList();

            var newRelationships = new List<TaskRelationshipEntity>();
            var taskRelationshipsChanges = Synchronize(
                 "SyncTaskRelationships",
                  newDictionary: shouldRelationships.ToDictionaryEx(n => new { n.FromTask, n.ToTask }),
                  oldDictionary: currentRelationships.ToDictionaryEx(o => new { o.FromTask, o.ToTask }),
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
                          return true;
                      }
                      return false;
                  },
                  merge: (k, n, o) =>
                  {
                      if(n.Type != o.Type)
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

            return taskRelationshipsChanges + taskChanges + commentChanges + attachmentChanges + modified.Count;
        }
    }

    private void SetHierarhyId(ObservableCollection<Node<IInfo>> tree, SqlHierarchyId newParent, Dictionary<SqlHierarchyId, SqlHierarchyId> maxChild)
    {
        var max = maxChild.TryGetS(newParent) ?? SqlHierarchyId.Null;

        foreach (var item in tree)
        {
            if (item.Value is TFSTaskInfo tti)
            {
                var oldRoute = tti.Route; //For debugging
                if (tti.Route == null  ||
                    tti.Route!.Value.GetAncestor(1) != newParent)
                {   
                    tti.Route = newParent.GetDescendant(max, SqlHierarchyId.Null);
                    max = tti.Route!.Value;
                }  

                SetHierarhyId(item.Children, tti.Route!.Value, maxChild);
            }
            else if(item.Value is CurrentRouteInfo cri)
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

    public static Guid? ExtractFileGuidFromImageTag(string value)
    {
        var raw = value.TryBetween("attachments/", "?") ??
                value.TryBetween("?FileNameGuid=", "&") ??
                value.TryBetween("?FileNameGUID=", "&") ??
                value.TryBetween("src=\"/", "?fileName=");

        if (raw == null)
            return null;

        return Guid.Parse(raw);
    }

    [return: NotNullIfNotNull("rawDescription")]
    string? ReplaceImageTags(string? rawDescription, Lite<TaskEntity> task, Lite<CommentEntity>? comment, Dictionary<Guid, AttachmentEntity> oldAttachments, DateTime dateTimeModified)
    {
        if (rawDescription == null)
            return null;

        WorkItemTrackingHttpClient client = connection.GetClient<WorkItemTrackingHttpClient>(this.currentSyncState.CancellationToken);

        var usedInlineImages = new List<AttachmentEntity>();

        var result = Regex.Replace(rawDescription, "(<img[^>]*>)", m =>
        {
            using (OperationLogic.AllowSave<AttachmentEntity>())
            {
                var fileID = ExtractFileGuidFromImageTag(m.Value);

                if (fileID == null)
                    return m.Value;

                var attachment = oldAttachments.GetOrCreate(fileID.Value, fId =>
                {
                    var bytes = CallService("GetAttachmentContentAsync", async () => (await client.GetAttachmentContentAsync(fId)).ReadAllBytes());

                    var fileName =
                    m.Value.TryBetween("fileName=", "\"") ??
                    m.Value.Between("FileName=", "\"");

                    return new AttachmentEntity()
                    {
                        CreationDate = dateTimeModified,
                        Task = task,
                        Comment = comment,
                        Type = AttachmentType.InlineImage,
                        File = new FilePathEmbedded(AttachmentFileType.Attachment, fileName, bytes),
                        User = AuthLogic.SystemUser!.ToLite(),
                        TfsLegacyId = fileID.Value,
                    }.Save();
                });

                usedInlineImages.Add(attachment);

                return "<img data-attachment-id=\"" + attachment.Id + "\"/>";
            }
        });

        return result;
    }


    public int SyncAttachments(WorkItem workItem, Lite<TaskEntity> task, Dictionary<Guid, AttachmentEntity> oldAttachments)
    {
        WorkItemTrackingHttpClient client = connection.GetClient<WorkItemTrackingHttpClient>(this.currentSyncState.CancellationToken);

        using (OperationLogic.AllowSave<AttachmentEntity>())
        {
            int attachmentChanges = Synchronize(
                  "SyncAttachments",
                  newDictionary: workItem.Relations.EmptyIfNull().Where(a => a.Rel == "AttachedFile").ToDictionaryEx(attachment => Guid.Parse(attachment.Url.AfterLast("/"))),
                  oldDictionary: oldAttachments.Values.Where(a => a.Type == AttachmentType.File || a.Type == AttachmentType.Image).ToDictionaryEx(o => o.TfsLegacyId!.Value),
                  createNew: (k, n) =>
                  {
                      var dateTimeCreated = (DateTime)n.Attributes["resourceCreatedDate"];
                      var bytes = CallService("GetAttachmentContentAsync", async () => (await client.GetAttachmentContentAsync(k)).ReadAllBytes());
                      var name = (string)n.Attributes["name"];
                      new AttachmentEntity
                      {
                          CreationDate = dateTimeCreated,
                          Task = task,
                          Type = MimeMapping.GetMimeType(name).StartsWith("image/") ? AttachmentType.Image : AttachmentType.File,
                          File = new FilePathEmbedded(AttachmentFileType.Attachment, name, bytes),
                          User = AuthLogic.SystemUser!.ToLite(),
                          TfsLegacyId = k,
                      }.Save();

                      return true;
                  },
                  removeOld: (k, o) =>
                  {
                      o.Delete();
                      SafeConsole.WriteColor(ConsoleColor.Red, '.');

                      return true;
                  },
                  merge: (k, n, o) =>
                  {
                      return false;
                  },
                  changeState: false);

            return attachmentChanges;
        }
    }

    public int SyncComments(TeamProject proj,  WorkItem wi, TaskEntity task, Dictionary<Guid, AttachmentEntity> oldAttachments, List<CommentEntity> current)
    {
        using (HeavyProfiler.Log("SyncComments"))
        {
            WorkItemTrackingHttpClient client = connection.GetClient<WorkItemTrackingHttpClient>(this.currentSyncState.CancellationToken);

            var comments = CallService("GetCommentsAsync", () => client.GetCommentsAsync(proj.Id, wi.Id!.Value));

            var should = comments.Comments.Select(c => new
            {
                c.CreatedDate,
                c.ModifiedDate,
                Task = task.ToLite(),
                LegacyId = c.Id,
                c.Text,
                User = GetOrImportUser(c.CreatedBy).ToLite(),
            });

            using (OperationLogic.AllowSave<CommentEntity>())
            {
                int commentChanges = Synchronize(
                "SyncComments",
                  newDictionary: should.ToDictionaryEx(n => n.LegacyId),
                  oldDictionary: current.ToDictionaryEx(o => (int)o.LegacyId!.Value),
                  createNew: (k, np) =>
                  {
                      var n = new CommentEntity
                      {
                          CreationDate = np.CreatedDate,
                          Task = np.Task,
                          LegacyId = np.LegacyId,
                          Text = np.Text,
                          User = np.User
                      }.Save();
                      n.Text = ReplaceImageTags(n.Text, task.ToLite(), n.ToLite(), oldAttachments, n.CreationDate);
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
                      o.Text = ReplaceImageTags(np.Text, task.ToLite(), o.ToLite(), oldAttachments, np.ModifiedDate);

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

#pragma warning disable CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.
public interface IInfo
{

}

internal class CurrentRouteInfo : IInfo
{
    public Lite<TaskEntity> Lite { get; set; }
    public int TaskNumber { get; set; }
    public SqlHierarchyId Route { get; set; }
    public bool RouteChanged { get; set; }

    public override string ToString() => $"CurrentRouteInfo {Route} (${TaskNumber})";
}

internal class TFSTaskInfo : IInfo
{
    public DateTime ModifiedDate { get; set; }
    public WorkItem WorkItem { get; set; }
    public int TaskNumber { get; set; }
    public DateTime? ArchivedOn { get; set; }
    public string Title { get; set; }
    public DateTime CreationDate { get; set; }
    public Lite<UserEntity> CreatedBy { get; set; }
    public string? Description { get; set; }
    public TaskState State { get; set; }
    public ColumnEntity? Column { get; set; }
    public List<LabelEntity> Labels { get; set; }
    public int? ParentTaskNumber { get; internal set; }
    public SqlHierarchyId? Route { get; set; }
    public int? Effort { get; internal set; }

    public override string ToString() => $"TFSTaskInfo {Route} ({TaskNumber} {ParentTaskNumber})";
}
#pragma warning restore CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.
