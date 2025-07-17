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
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Project,
                      e.Classification,
                  });

            ProjectClassificationGraph.Register();

            sb.Include<ProjectArtifactGroupEntity>()
                  .WithSave(ProjectArtifactGroupOperation.Save)
                  .WithDelete(ProjectArtifactGroupOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name
                  });

            sb.Include<ProjectArtifactEntity>()
                  .WithSave(ProjectArtifactOperation.Save)
                  .WithDelete(ProjectArtifactOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.ArtifactGroup,
                      e.Artifact
                  });
        }
    }


    public class ProjectClassificationGraph : Graph<ProjectClassificationEntity>
    {
        public static void Register()
        {
            new Execute(ProjectClassificationOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    e.Project.InDB().UnsafeUpdatePart(e => e).Set(p => p.ClassificationType, p => e.Classification).Execute();
                },
            }.Register();

            new Delete(ProjectClassificationOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
