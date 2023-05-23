using Signum.Files;

namespace Meros.Planning;
public static class SkillLogic
{
    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm skillCertificateFolder)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<SkillGroupEntity>()
                .WithSave(SkillGroupOperation.Save)
                .WithDelete(SkillGroupOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name
                });
        }

        sb.Include<SkillSubGroupEntity>()
                  .WithUniqueIndex(s => new {s.Group, s.Name })
                  .WithSave(SkillSubGroupOperation.Save)
                  .WithDelete(SkillSubGroupOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Group,
                      e.Name,
                      e.Description
                  });

        sb.Include<UserSkillEntity>()
                  .WithSave(UserSkillOperation.Save)
                  .WithDelete(UserSkillOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.User,
                      e.SkillSubGroup,
                      e.Title,
                      e.Level
                  });

        FileTypeLogic.Register(SkillCertificateFileType.Certificate, skillCertificateFolder);
    }
}
