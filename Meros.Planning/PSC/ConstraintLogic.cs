using Meros.Roadmap;

namespace Meros.Planning.PSC;

public static class ConstraintLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectConstraintEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.Number,
                    e.Title,
                    e.Project,
                });
            ProjectConstrainGraph.Register();
        }
    }

    public class ProjectConstrainGraph : Graph<ProjectConstraintEntity>
    {
        public static void Register()
        {
            new Execute(ProjectConstraintOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    if (e.IsNew)
                        e.SetReadonly(w => w.Number, (Database.Query<ProjectConstraintEntity>().Where(p => p.Project.Is(e.Project)).Max(p => p.Number) ?? 0) + 1 );

                    if (e.IsEvent && e.Event == null)
                    {
                        using (OperationLogic.AllowSave<EventEntity>())
                        {
                            var prjEvent = new EventEntity
                            {
                                Project = e.Project,
                                Date = e.EventDate!.Value,
                                Name = e.Title.Trim(),
                                Description = e.Description,
                            }.Save();
                            e.Event= prjEvent.ToLite();
                            e.Save();
                        }
                    }

                    if (!e.IsEvent && e.Event != null)
                    {
                        e.Event = null;
                        e.Save();
                    }
                    var pd = (Dictionary<string, List<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, List<string>>());
                    pd.Add($"{TypeLogic.GetCleanName(e.GetType())}{e.Project.Id}", ["Null"]);
                },
            }.Register();

            new Delete(ProjectConstraintOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.Delete();
                    var pd = (Dictionary<string, List<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, List<string>>());
                    pd.Add($"{TypeLogic.GetCleanName(e.GetType())}{e.Project.Id}", ["Null"]);
                },
            }.Register();
        }
    }
}
