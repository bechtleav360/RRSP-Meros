using Meros.Project;
using Microsoft.SqlServer.Types;
using Signum.API;

namespace Meros.Planning.PSC;

public static class GoalLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectGoalEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.RouteId,
                    e.Title,
                    e.Project,
                });
            ProjectGoalGraph.Register();
        }
    }

    public class ProjectGoalGraph : Graph<ProjectGoalEntity>
    {
        public static void Register()
        {
            new Execute(ProjectGoalOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.HandleSave();
                },
            }.Register();

            new Delete(ProjectGoalOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();
                },
            }.Register();
        }
    }
}
