namespace Meros.WorkLogs.Documents;
public static class SpecialResourceLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<SpecialResourceEntity>()
            .WithSave(SpecialResourceOperation.Save)
            .WithDelete(SpecialResourceOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.AccountName,
                e.ResourceNumber
            });
    }
}
