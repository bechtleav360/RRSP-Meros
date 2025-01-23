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

            new Execute(ProjectGoalOperation.CreateSibling)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<ProjectGoalEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(ProjectGoalOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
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
