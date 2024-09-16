namespace Meros.Career.Protocol;

public static class ProtocolLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProtocolEntity>()
                .WithSave(ProtocolOperation.Save)
                .WithDelete(ProtocolOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.Date,
                    e.Type,
                    e.Title
                });
        }
    }
}
