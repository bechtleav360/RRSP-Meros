using Signum.Entities.Reflection;

namespace Agile360.Working;

public partial class JIRASynchronizer
{
    public int SyncLables(List<JiraIssue> issues, ProjectEntity project)
    {
        var currentLabels = Database.Query<LabelEntity>().Where(l => l.Project.Is(project) ).Where(a => a.JiraLegacyId != null).ToList();

        var shouldLabels = new List<LabelEntity>();

        var labelTaskType = Database.Query<LabelTypeEntity>().Where(lt => lt.Kind == LabelKind.TaskType).SingleEx();
        var issueTypes = issues.Where(i => i.Fields.Issuetype!.Name != "Epic").Select(il => il.Fields.Issuetype).NotNull().Select(a => new { a.Id, a.Name }).Distinct().ToList();
        issueTypes.Add(new { Id = "0", Name = "Epic" });
        shouldLabels.AddRange(issueTypes.Select(ep => new LabelEntity()
        {
            JiraLegacyId = ep.Id,
            Name = ep.Name.Trim(),
            Project = project.ToLite(),
            State = LabelState.Active,
            Type = labelTaskType,
        }));

        shouldLabels.AddRange(issues.Where(i => i.Fields.Issuetype!.Name != "Epic").SelectMany(il => il.Fields!.Labels).Distinct().Select(l => new LabelEntity()
        {
            JiraLegacyId =  l,
            Name = l,
            Project = project.ToLite(),
            State = LabelState.Active,
        }));


        var newEntities = new List<LabelEntity>();
        var labelChanges = Synchronize(
              "SyncLabels",
              newDictionary: shouldLabels.ToDictionaryEx(n => n.JiraLegacyId!),
              oldDictionary: currentLabels.ToDictionaryEx(o => o.JiraLegacyId!),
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
}
