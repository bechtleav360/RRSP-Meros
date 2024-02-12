using Meros.Project;
using Meros.Project.Customers;
using Meros.Risk;

namespace Meros.Planning.PSC;

public class ConstrainLogic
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
