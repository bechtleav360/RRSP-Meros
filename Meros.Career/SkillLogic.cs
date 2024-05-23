using Signum.Files;

namespace Meros.Career;

public static class SkillLogic
{

    [AutoExpressionField]
    public static IQueryable<PracticeEntity> Practices(this Lite<SkillEntity> practice) =>
        As.Expression(() => Database.Query<PracticeEntity>().Where(a => a.ImportantSkills.Contains(practice)));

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

        sb.Include<SkillEntity>()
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
                      e.Skill,
                      e.Level
                  });

        FileTypeLogic.Register(SkillCertificateFileType.Certificate, skillCertificateFolder);
    }
}
