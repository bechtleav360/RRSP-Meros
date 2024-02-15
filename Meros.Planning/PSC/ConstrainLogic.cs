using Meros.Project;
using Meros.Project.Customers;
using Meros.Risk;
using Meros.Roadmap;

namespace Meros.Planning.PSC;

public static class ConstrainLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectConstrainEntity>()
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

            if (sb.WebServerBuilder != null)
            {
                ConstrainServer.Start(sb.WebServerBuilder.WebApplication);
            }
        }
    }

    public class ProjectConstrainGraph : Graph<ProjectConstrainEntity>
    {
        public static void Register()
        {
            new Execute(ProjectConstrainOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    if (e.IsNew)
                        e.SetReadonly(w => w.Number, (Database.Query<ProjectConstrainEntity>().Where(p => p.Project.Is(e.Project)).Max(p => p.Number) ?? 0) + 1 );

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
                },
            }.Register();

            new Delete(ProjectConstrainOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.Delete();
                },
            }.Register();
        }
    }
}
