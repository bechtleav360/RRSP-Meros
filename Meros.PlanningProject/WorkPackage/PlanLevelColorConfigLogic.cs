namespace Meros.PlanningProject.WorkPackage;

public static class PlanLevelColorConfigLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        sb.Include<PlanLevelColorConfigEntity>()
            .WithSave(PlanLevelColorConfigOperation.Save)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Level
            });
    }
}
