using Microsoft.TeamFoundation.Core.WebApi;
using Microsoft.TeamFoundation.WorkItemTracking.WebApi;
using Microsoft.TeamFoundation.WorkItemTracking.WebApi.Models;

namespace Meros.Tasks;

public partial class TFSSynchronizer
{
    private TeamProject GetTeamProject()
    {
        return CallService("GetProject", () => connection.GetClient<ProjectHttpClient>(this.currentSyncState.CancellationToken).GetProject(project.Mixin<DomainSynchronizationMixin>().SyncIntegration!.ProjectName));
    }

    private int SyncLabels()
    {
        this.currentSyncState.SetState("SyncLabels...");
        TeamProject projectTFS = GetTeamProject();

        var currentLabels = Database.Query<LabelEntity>().Where(l => l.Domain.Is(project)).Where(a => a.TfsLegacyId != null).ToList();

        var shouldLabels = new List<LabelEntity>();

        {
            var tags = CallService("GetTagsAsync", () => connection.GetClient<TaggingHttpClient>(this.currentSyncState.CancellationToken).GetTagsAsync(projectTFS.Id));
            shouldLabels.AddRange(tags.Select(t => new LabelEntity()
            {
                TfsLegacyId = t.Id,
                Name = t.Name.Trim(),
                Domain = project.ToLite(),
                State = LabelState.Active,
            }));
        }
        {
            var labelIterationType = Database.Query<LabelTypeEntity>().Where(lt => lt.Kind == LabelKind.Iteration).SingleEx();
            var rootIteration = CallService("GetClassificationNodeAsync", () => connection.GetClient<WorkItemTrackingHttpClient>(this.currentSyncState.CancellationToken).GetClassificationNodeAsync(projectTFS.Id, TreeStructureGroup.Iterations, depth: 10));

            //var iterations = CallService("GetTeamIterationsAsync", () => connection.GetClient<WorkHttpClient>(this.currentSyncState.CancellationToken).GetTeamIterationsAsync(new TeamContext(projectTFS.Id)));


            var labels = TreeHelper.DepthFirst(rootIteration, a => a.Children.EmptyIfNull()).Select(r => new LabelEntity()
            {
                TfsLegacyId = r.Identifier,
                Name = r.Path.After("\\").Replace("\\Iteration", "").Trim(),
                Domain = project.ToLite(),
                State = LabelState.Active,
                SprintStart = ((DateTime?)r.Attributes?.TryGet("startDate"))?.ToDateOnly(),
                SprintEnd = ((DateTime?)r.Attributes?.TryGet("finishDate"))?.ToDateOnly(),
                Type = labelIterationType,
            }).ToList();

            shouldLabels.AddRange(labels);
        }
        {
            var labelTeamType = Database.Query<LabelTypeEntity>().Where(lt => lt.Kind == LabelKind.Team).SingleEx();
            var rootArea = CallService("GetClassificationNodeAsync", () => connection.GetClient<WorkItemTrackingHttpClient>(this.currentSyncState.CancellationToken).GetClassificationNodeAsync(projectTFS.Id, TreeStructureGroup.Areas, depth: 10));

            shouldLabels.AddRange(TreeHelper.DepthFirst(rootArea, a => a.Children.EmptyIfNull()).Select(r => new LabelEntity()
            {
                TfsLegacyId = r.Identifier,
                Name = r.Path.After("\\").Replace("\\Area", "").Trim(),
                Domain = project.ToLite(),
                State = LabelState.Active,
                Type = labelTeamType,
            })); ;
        }
        {
            var prevLegacyIds = currentLabels.Where(a => a.Type?.Kind == LabelKind.TaskType).ToDictionary(a => a.Name, a => a.TfsLegacyId!.Value);

            var labelTaskType = Database.Query<LabelTypeEntity>().Where(lt => lt.Kind == LabelKind.TaskType).SingleEx();
            var workItemTypes = CallService("GetWorkItemTypesAsync", () => connection!.GetClient<WorkItemTrackingHttpClient>(this.currentSyncState.CancellationToken)
                .GetWorkItemTypesAsync(project.Mixin<DomainSynchronizationMixin>().SyncIntegration!.ProjectName));
            shouldLabels.AddRange(workItemTypes.Select(wit => new LabelEntity()
            {
                TfsLegacyId = prevLegacyIds.TryGetS(wit.Name.Trim()) ?? Guid.NewGuid(),
                Name = wit.Name.Trim(),
                Domain = project.ToLite(),
                State = LabelState.Active,
                Type = labelTaskType,
            }));
        }

        var newEntities = new List<LabelEntity>();
        var labelChanges = Synchronize(
              "SyncLabels",
              newDictionary: shouldLabels.ToDictionaryEx(n => n.TfsLegacyId!.Value),
              oldDictionary: currentLabels.ToDictionaryEx(o => o.TfsLegacyId!.Value),
              createNew: (k, n) =>
              {
                  newEntities.Add(n);
                  SafeConsole.WriteColor(ConsoleColor.Green, '.');

                  return true;
              },
              removeOld: (k, o) =>
              {
                  if (o.State != LabelState.Discarded)
                  {
                      o.Execute(LabelOperation.Discard);
                      SafeConsole.WriteColor(ConsoleColor.Yellow, '.');

                      return true;
                  }

                  return false;
              },
              merge: (k, n, o) =>
              {
                  if (o.State == LabelState.Discarded)
                      o.Execute(LabelOperation.Reactivate);

                  o.Name = n.Name;
                  o.Type ??= n.Type;
                  o.Domain = n.Domain;
                  o.SprintStart = n.SprintStart;
                  o.SprintEnd = n.SprintEnd;

                  if (GraphExplorer.IsGraphModified(o))
                  {
                      o.Execute(LabelOperation.Save);
                      return true;
                  }

                  return false;
              });

        //Some labels could re-appear with a different
        var labelsByNameAndType = Database.Query<LabelEntity>().Where(l => l.Domain.Is(project)).Where(a => a.TfsLegacyId == null).ToList().ToDictionaryEx(a => new { a.Name, a.Type });
        foreach (var n in newEntities.ToList())
        {
            var o = labelsByNameAndType.TryGetC(new { n.Name, n.Type }) ??
                (n.Name.Contains("\\") ? labelsByNameAndType.TryGetC(new { Name = n.Name.After("\\"), n.Type }) : null);

            if (o != null)
            {
                newEntities.Remove(n);

                if (o.State == LabelState.Discarded)
                    o.Execute(LabelOperation.Reactivate);

                o.TfsLegacyId = n.TfsLegacyId;
                o.Name = n.Name;
                o.Type ??= n.Type;
                o.Domain = n.Domain;
                o.SprintStart = n.SprintStart;
                o.SprintEnd = n.SprintEnd;

                if (GraphExplorer.IsGraphModified(o))
                {
                    o.Execute(LabelOperation.Save);
                }
            }
        }

        BulkInserter.BulkInsert(newEntities);

        return labelChanges;
    }
}
