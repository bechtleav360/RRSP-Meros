using Meros.Roadmap;

namespace Meros.Planning.PSC;

public static class ConstraintLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectConstraintEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.RouteId,
                    e.Title,
                    e.Project,
                });
            ProjectConstrainGraph.Register();
        }
    }

    public class ProjectConstrainGraph : Graph<ProjectConstraintEntity>
    {
        public static void Register()
        {
            new Execute(ProjectConstraintOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.HandleSave();

                    if (e.IsEvent && e.Event == null)
                    {
                        using (OperationLogic.AllowSave<EventEntity>())
                        {
                            var prjEvent = new EventEntity
                            {
                                Project = e.Project,
                                Date = e.EventDate!.Value,
                                Name = e.Title.Trim(),
                                Description = e.Description,
                            }.Save();
                            e.Event= prjEvent.ToLite();
                            e.Save();
                        }
                    }

                    if (!e.IsEvent && e.Event != null)
                    {
                        e.Event = null;
                        e.Save();
                    }
                },
            }.Register();

            new Execute(ProjectConstraintOperation.CreateSibling)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<ProjectConstraintEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(ProjectConstraintOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
                },
            }.Register();

            new Delete(ProjectConstraintOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();
                },
            }.Register();
        }
    }
}
