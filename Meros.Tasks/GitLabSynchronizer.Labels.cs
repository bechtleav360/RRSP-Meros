using Meros.Project;
using System.Globalization;

namespace Meros.Tasks;

public partial class GitLabSynchronizer
{
    public int SyncLables(List<GitLabIssue> issues, ProjectEntity project)
    {
        var currentLabels = Database.Query<LabelEntity>().Where(l => l.Project.Is(project)).ToList();
        var labels = GetLabels().Result;

        var shouldLabels = labels.Select(l => new LabelEntity { Name = l.Name!, Project = this.project.ToLite(), Color = l.Color }).ToList();

        var labelTaskType = Database.Query<LabelTypeEntity>().Where(lt => lt.Kind == LabelKind.TaskType).SingleEx();
        var issueTypes = issues.Select(il => il.IssueType).NotNull().Distinct().ToList();
        shouldLabels.AddRange(issueTypes.Select(ep => new LabelEntity()
        {
            Name = ep.Trim(),
            Project = project.ToLite(),
            State = LabelState.Active,
            Type = labelTaskType,
        }));

        var newEntities = new List<LabelEntity>();
        var labelChanges = Synchronize(
              "SyncLabels",
              newDictionary: shouldLabels.ToDictionaryEx(n => n.Name),
              oldDictionary: currentLabels.ToDictionaryEx(o => o.Name),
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
                  o.Project = n.Project;
                  o.Color = n.Color;

                  if (GraphExplorer.IsGraphModified(o))
                  {
                      o.Execute(LabelOperation.Save);
                      return true;
                  }

                  return false;
              });

        BulkInserter.BulkInsert(newEntities);

        return labelChanges;
    }

    private async Task<List<GitLabLabel>> GetLabels()
    {
        List<GitLabLabel> result = new List<GitLabLabel>();

        int page = 1;
        while (true)
        {
            var labels = await GetJson<List<GitLabLabel>>($"{baseURL}/api/v4/projects/{this.GitLabProject.Id}/labels?per_page=100&page={page}");

            if (labels.Count == 0)
                break;

            result.AddRange(labels);

            page++;
        }
        return result;
    }
}
