namespace Meros.Project;

public static class PracticeLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<PracticeEntity>()
                .WithSave(PracticeOperation.Save)
                .WithDelete(PracticeOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.LongName,
                    e.OrganizationalUnit
                });
        }
    }
}
