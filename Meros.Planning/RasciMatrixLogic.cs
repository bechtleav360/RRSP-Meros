using Meros.Project;
using Meros.Project.Customers;

namespace Meros.Planning;

public static class RasciMatrixLogic
{

    [AutoExpressionField]
    public static ProjectRASCIMatrixEntity? RASCIMatrix(this ProjectEntity e) =>
        As.Expression(() => Database.Query<ProjectRASCIMatrixEntity>().Where(a => a.Project.Is(e)).SingleOrDefault());

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<RASCIMatrixTemplateEntity>()
                .WithVirtualMList(e => e.Tasks, t => t.Parent)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name
                });

            RASCIMatrixTemplateGraph.Register();

            sb.Include<RASCIMatrixTemplateTaskEntity>()
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Parent,
                      e.Task
                  });

            RASCIMatrixTemplateTaskGraph.Register();

            sb.Include<ProjectRoleEntity>()
                  .WithSave(ProjectRoleOperation.Save)
                  .WithDelete(ProjectRoleOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Project,
                      e.Name
                  });

            sb.Include<ProjectRASCIMatrixEntity>()
                .WithVirtualMList(e => e.Tasks, t => t.Parent)
                .WithExpressionFrom((ProjectEntity p) => p.RASCIMatrix())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Project
                });

            ProjectRASCIMatrixGraph.Register();

            sb.Include<ProjectRASCIMatrixTaskEntity>()
                  .WithSave(ProjectRASCIMatrixTaskOperation.Save)
                  .WithDelete(ProjectRASCIMatrixTaskOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Parent,
                      e.Task
                  });
        }
    }

    public class RASCIMatrixTemplateGraph : Graph<RASCIMatrixTemplateEntity>
    {
        public static void Register()
        {
            new ConstructFrom<RASCIMatrixTemplateEntity>(RASCIMatrixTemplateOperation.Clone)
            {
                Construct = (e, args) => new RASCIMatrixTemplateEntity
                {
                    Name = "Clone " + e.Name,
                    Roles = e.Roles.ToMList(),
                    Tasks = e.Tasks.Select(t => new RASCIMatrixTemplateTaskEntity { Task = t.Task, Description = t.Description, Roles = t.Roles.Select(r => new RASCIMatrixTaskRoleEmbedded { RASCI = r.RASCI, Role = r.Role }).ToMList() }).ToMList(),
                }
            }.Register();

            new Execute(RASCIMatrixTemplateOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    using (OperationLogic.AllowSave<RASCIMatrixTemplateTaskEntity>())
                        e.Save();
                },
            }.Register();

            new Delete(RASCIMatrixTemplateOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }

    public class RASCIMatrixTemplateTaskGraph : Graph<RASCIMatrixTemplateTaskEntity>
    {
        public static void Register()
        {
            new Execute(RASCIMatrixTemplateTaskOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                },
            }.Register();

            new Delete(RASCIMatrixTemplateTaskOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }


    public class ProjectRASCIMatrixGraph : Graph<ProjectRASCIMatrixEntity>
    {
        public static void Register()
        {
            new ConstructFrom<RASCIMatrixTemplateEntity>(ProjectRASCIMatrixOperation.CreateFromTemplate)
            {
                Construct = (e, args) => 
                {
                    var project = args.GetArg<Lite<ProjectEntity>>();
                    var projectRoles = Database.Query<ProjectRoleEntity>().Where(p => p.Project.Is(project)).ToList();
                    e.Roles.Where(r => !projectRoles.Any(pr => pr.Name == r.Name)).Select(r => new ProjectRoleEntity { Project = project, Name = r.Name}).BulkInsertQueryIds(e => new {e.Project, e.Name });
                    var rolesDic = Database.Query<ProjectRoleEntity>().Where(p => p.Project.Is(project)).ToDictionary(r => r.Name);

                    return new ProjectRASCIMatrixEntity
                    {
                        Project = project,
                        Name = e.Name,
                        Roles = e.Roles.Select(r => rolesDic.GetOrThrow(r.Name)).ToMList(),
                        Tasks = e.Tasks.Select(t => new ProjectRASCIMatrixTaskEntity { Task = t.Task, Description = t.Description, Roles = t.Roles.Select(r => new RASCIMatrixTaskRoleEmbedded { RASCI = r.RASCI, Role = rolesDic.GetOrThrow(r.Role.Name) }).ToMList() }).ToMList(),
                    };
                }
            }.Register();

            new Execute(ProjectRASCIMatrixOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    using (OperationLogic.AllowSave<ProjectRASCIMatrixTaskEntity>())
                        e.Save();
                },
            }.Register();

            new Delete(ProjectRASCIMatrixOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
