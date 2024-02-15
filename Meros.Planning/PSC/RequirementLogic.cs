namespace Meros.Planning.PSC;

public class RequirementLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectRequirementEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.RouteId,
                    e.Title,
                    e.Project,
                });
            ProjectRequirementGraph.Register();

            sb.Include<EstimationSizeEntity>()
                  .WithSave(SizeOperation.Save)
                  .WithDelete(SizeOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Min,
                      e.Max
                  });

            if (sb.WebServerBuilder != null)
            {
                RequirementServer.Start(sb.WebServerBuilder.WebApplication);
            }
        }
    }

    public class ProjectRequirementGraph : Graph<ProjectRequirementEntity>
    {
        public static void Register()
        {
            new Execute(ProjectRequirementOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    if (e.IsNew)
                    {
                        e.SetRoute();
                        e.SetReadonly(w => w.RouteId, e.Route.ToString().RemoveStart(1).Replace("/", "."));
                    }

                    e.Save();
                    using (var ec = new EntityCache())
                    {
                        EntityCache.Add(e);
                        RouteFixer.FixRoutes<ProjectRequirementEntity>(e.Project);
                    }
                },
            }.Register();

            new Delete(ProjectRequirementOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    Database.Query<ProjectRequirementEntity>()
                        .Where(w => w.Project.Is(e.Project) && w.RouteId!.StartsWith(e.RouteId!)).OrderByDescending(w => w.Route)
                        .ToList()
                        .ForEach(w => w.Delete());
                },
            }.Register();
        }
    }
}
