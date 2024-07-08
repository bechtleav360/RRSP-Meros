namespace Meros.WorkLogs;
public static class WorkLocationLogLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<WorkLocationLogEntity>()
                .WithUniqueIndex(e => new { e.User, e.Date })
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.Date,
                    e.LastChange,
                    e.WorkLocation
                });
            WorkLocationLogGraph.Register();
        }
    }
}

public class WorkLocationLogGraph : Graph<WorkLocationLogEntity>
{
    public static void Register()
    {
        new Execute(WorkLocationLogOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (wll, _) =>
            {
            }
        }.Register();

        new Delete(WorkLocationLogOperation.Delete)
        {
            Delete = (wll, _) =>
            {
                wll.Delete();
            },
        }.Register();
    }
}

