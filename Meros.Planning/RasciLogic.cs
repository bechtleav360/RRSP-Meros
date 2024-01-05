using Meros.Project;
using Meros.Project.Customers;

namespace Meros.Planning;

public static class RasciLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectRASCIMatrixEntity>()
                .WithVirtualMList(e => e.Tasks, t => t.Parent)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Project
                });

            ProjectRASCIMatrixGraph.Register();

            sb.Include<RasciTaskEntity>()
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Parent,
                      e.Task
                  });

            RasciTaskGraph.Register();
        }
    }

    public class ProjectRASCIMatrixGraph : Graph<ProjectRASCIMatrixEntity>
    {
        public static void Register()
        {
            new ConstructFrom<ProjectRASCIMatrixEntity>(ProjectRASCIMatrixOperation.Clone)
            {
                Construct = (e, args) => {
                    var proj = args.GetArg<Lite<ProjectEntity>>();

                    return new ProjectRASCIMatrixEntity
                    {
                        Project = proj,
                        Roles = e.Roles.ToMList(),
                        Tasks = e.Tasks.Select(t => new RasciTaskEntity { Task = t.Task, Description = t.Description, Roles = t.Roles.Select(r => new TaskRoleEmbedded { RASCI = r.RASCI, Role = r.Role}).ToMList() }).ToMList(),
                    };
                },
            }.Register();

            new Execute(ProjectRASCIMatrixOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    using (OperationLogic.AllowSave<RasciTaskEntity>())
                        e.Save();
                },
            }.Register();

            new Delete(ProjectRASCIMatrixOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }

    public class RasciTaskGraph : Graph<RasciTaskEntity>
    {
        public static void Register()
        {
            new Execute(RasciTaskOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                },
            }.Register();

            new Delete(RasciTaskOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
