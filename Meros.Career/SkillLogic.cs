using Signum.Files;

namespace Meros.Career;

public static class SkillLogic
{

    [AutoExpressionField]
    public static IQueryable<CareerPathEntity> CarrerPaths(this SkillEntity practice) =>
        As.Expression(() => Database.Query<CareerPathEntity>().Where(a => a.SpecificSkills.Contains(practice.ToLite())));

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm skillCertificateFolder)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<SkillGroupEntity>()
                .WithSave(SkillGroupOperation.Save)
                .WithDelete(SkillGroupOperation.Delete)
                .WithUniqueIndex(a => a.IsGeneral, a => a.IsGeneral)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name
                });


            sb.Include<SkillEntity>()
                .WithUniqueIndex(s => new { s.Group, s.Name })
                .WithExpressionTo(s => s.CarrerPaths())
                .WithLiteModel(sk => new SkillLiteModel { Group = sk.Group, Name = sk.Name })
                .WithSave(SkillSubGroupOperation.Save)
                .WithDelete(SkillSubGroupOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Description,
                    e.Group,
                });

            sb.Include<UserSkillEntity>()
                .WithUniqueIndex(us => new { us.User, us.Skill })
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

            sb.Include<LearningEntity>()
                .WithSave(LearningOperation.Save)
                .WithDelete(LearningOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.Skill,
                    e.Name,
                    e.Duration,
                    e.Date,
                    e.ExpireDate,
                });

            sb.Include<ExperienceEntity>()
                .WithSave(ExperienceOperation.Save)
                .WithDelete(ExperienceOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.ProjectName,
                    e.Company,
                    e.From,
                    e.To,
                });

            FileTypeLogic.Register(SkillCertificateFileType.Certificate, skillCertificateFolder);
        }
    }
}
