using Meros.Project;
using Meros.Tasks;

namespace Meros.Planning.Sprint;

public static class SprintLogic
{

    [AutoExpressionField]
    public static IQueryable<SprintEntity> Sprints(this ProjectEntity e) =>
        As.Expression(() => Database.Query<SprintEntity>().Where(a => a.Project.Is(e)));


    [AutoExpressionField]
    public static IQueryable<SprintDayEntity> SprintDays(this TaskEntity e) =>
        As.Expression(() => Database.Query<SprintDayEntity>().Where(a => a.Tasks.Contains(e.ToLite())));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(ProjectSprintMixin));

            sb.Include<SprintEntity>()
                .WithUniqueIndex(e => new {e.Project, e.Number})
                .WithExpressionFrom((ProjectEntity p) => p.Sprints())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Project,
                    e.Number,
                    e.StartDate,
                    e.EndDate,
                    SprintChart = e.Id.ToString(),
                });

            SprintGraph.Register();

            sb.Include<SprintDayEntity>()
                  .WithSave(SprintDayOperation.Save)
                  .WithDelete(SprintDayOperation.Delete)
                  .WithExpressionFrom((TaskEntity t) => t.SprintDays())
                  .WithUniqueIndex(e => new {e.Sprint, e.User, e.Date })
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Sprint,
                      e.User,
                      e.Date,
                      e.Mood
                  });

            sb.Include<ProjectTeamEntity>()
                  .WithSave(ProjectTeamOperation.Save)
                  .WithDelete(ProjectTeamOperation.Delete)
                  .WithUniqueIndex(e => new {e.Project, e.Name })
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Project
                  });
        }
    }


    public class SprintGraph : Graph<SprintEntity>
    {
        public static void Register()
        {
            new ConstructFrom<ProjectEntity>(SprintOperation.CreateSprintFromProject)
            {
                Construct = (project, args) => {
                    var sprintSetting = project.Mixin<ProjectSprintMixin>().SprintSetting;
                    if (sprintSetting == null)
                        throw new InvalidOperationException(SprintMessage.ProjectSprintConfigurationIsEmpty.NiceToString());

                    var duration = sprintSetting.Duration * 7;

                    var lastSprint = project.Sprints().OrderByDescending(s => s.Number).FirstOrDefault();
                    var sprint  = new SprintEntity
                    {
                        Project = project.ToLite(),
                        Number = (lastSprint?.Number ?? 0) + 1,
                        StartDate = lastSprint?.EndDate.AddDays(1) ?? sprintSetting.StartDate,
                        EndDate = lastSprint?.EndDate.AddDays(duration) ?? sprintSetting.StartDate.AddDays(duration - 1),
                    }.Save();
                    return sprint;
                },
            }.Register();

            new Execute(SprintOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Delete(SprintOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
