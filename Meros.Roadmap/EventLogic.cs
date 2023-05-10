namespace Agile360.ProMT;
public static class EventLogic
{    
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<EventEntity>()
                .WithUniqueIndex(e => new {e.Project, e.Name })
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Date,
                    e.Name,
                    e.Project,
                    e.Description,
                });

            EventGraph.Register();
        }
    }

    public class EventGraph : Graph<EventEntity>
    {
        public static void Register()
        {
            new Execute(EventOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Delete(EventOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
