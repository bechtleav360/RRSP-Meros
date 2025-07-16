namespace Meros.Project;

public static class ProjectClassificationLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectClassificationItemEntity>()
                .WithSave(ProjectClassificationItemOperation.Save)
                .WithDelete(ProjectClassificationItemOperation.Delete)
                .WithVirtualMList(c => c.Answers, a => a.ClassificationItem)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Number,
                    e.Title
                });

            sb.Include<ProjectClassificationEntity>()
                  .WithSave(ProjectClassificationOperation.Save)
                  .WithDelete(ProjectClassificationOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Project,
                      e.Classification,
                  });
        }
    }
}
