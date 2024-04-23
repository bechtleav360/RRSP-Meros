namespace Meros.Planning.Base;

public static class BaseLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectTeamEntity>()
                  .WithSave(ProjectTeamOperation.Save)
                  .WithDelete(ProjectTeamOperation.Delete)
                  .WithUniqueIndex(e => new { e.Project, e.Name })
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Project
                  });

            sb.Include<PlanningRoleEntity>()
                  .WithSave(PlanningRoleOperation.Save)
                  .WithDelete(PlanningRoleOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Member,
                      e.CapacityPerWeek,
                      e.Team,
                      e.Project
                  });
        }
    }
}
