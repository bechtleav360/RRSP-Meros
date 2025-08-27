namespace Meros.Planning.WorkPackage;

public static class PlanLevelColorConfigLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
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
}
