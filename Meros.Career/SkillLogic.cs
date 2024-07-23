using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.DynamicQuery.Tokens;
using Signum.Files;

namespace Meros.Career;

public static class SkillLogic
{

    [AutoExpressionField]
    public static IQueryable<CareerPathEntity> CareerPaths(this SkillEntity practice) =>
        As.Expression(() => Database.Query<CareerPathEntity>().Where(a => a.SpecificSkills.Contains(practice.ToLite())));


    [AutoExpressionField]
    public static IQueryable<UserSkillEntity> UserSkills(this UserEntity e) =>
        As.Expression(() => Database.Query<UserSkillEntity>().Where(a => a.User.Is(e)));

    public static ResetLazy<HashSet<SkillEntity>> SkillCache;

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm skillCertificateFolder)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<SkillGroupEntity>()
                .WithLiteModel(sg => new SkillGroupLiteModel {  IsGeneral = sg.IsGeneral, Name = sg.Name})
                .WithVirtualMList(a => a.Skills, s => s.Group, SkillOperation.Save, SkillOperation.Delete)
                .WithSave(SkillGroupOperation.Save)
                .WithDelete(SkillGroupOperation.Delete)
                .WithUniqueIndex(a => a.IsGeneral, a => a.IsGeneral)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.IsGeneral,
                });


            sb.Include<SkillEntity>()
                .WithUniqueIndex(s => new { s.Group, s.Name })
                .WithExpressionTo(s => s.CareerPaths())
                .WithLiteModel(sk => new SkillLiteModel { Group = sk.Group, Name = sk.Name })
                .WithSave(SkillOperation.Save)
                .WithDelete(SkillOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Description,
                    e.Group,
                    e.NumLevels,
                });

            SkillCache = sb.GlobalLazy(() => Database.Query<SkillEntity>().ToHashSet(), new InvalidateWith(typeof(SkillEntity)));

            sb.Include<UserSkillEntity>()
                .WithUniqueIndex(us => new { us.User, us.Skill })
                .WithSave(UserSkillOperation.Save)
                .WithDelete(UserSkillOperation.Delete)
                .WithExpressionFrom((UserEntity u) => u.UserSkills())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.Skill,
                    e.SkillLevel
                });



            new Graph<UserEntity>.Execute(UserSkillOperation.RestartSkillEstimation)
            {
                CanExecuteExpression = a => a.UserSkills().Any(a => a.State == UserSkillState.Confirmed) ? null : "No Confirmed",
                Execute = (e, _) => {
                    e.UserSkills().Where(a => a.State == UserSkillState.Confirmed)
                        .UnsafeUpdate()
                        .Set(a => a.State, a => UserSkillState.Estimation)
                        .Set(a => a.SkillLevelFromPrincipal, a => null)
                        .Set(a => a.SkillLevelFromTalent, a => null)
                        .Execute();
                },
            }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();


            new Graph<UserEntity>.Execute(UserSkillOperation.FinishSkillEstimations)
            {
                CanExecuteExpression = a => a.UserSkills().Any(a => a.State == UserSkillState.Estimation) ? null : "No Estimation",
                Execute = (e, _) => {
                    e.UserSkills().Where(a => a.State == UserSkillState.Estimation)
                        .UnsafeUpdate()
                        .Set(a => a.State, a => UserSkillState.Confirmed)
                        .Execute();
                },
            }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

            QueryUtils.OrderAdapters.Add(qt =>
            {
                if (qt.Type.UnNullify() == typeof(UserSkillEntity))
                    return ctx =>
                    {
                        var exp = qt.BuildExpression(ctx);

                        return Expression.Property(exp, nameof(UserSkillEntity.SkillLevel));
                    };

                return null;
            });

            EntityPropertyToken.CustomIsAllowed += pr =>
            {
                if (pr.RootType == typeof(UserSkillEntity))
                {
                    if (pr.PropertyInfo!.Name == nameof(UserSkillEntity.SkillLevelFromPrincipal))
                    {
                        if (!UserCareerPermission.ShowAlwaysSkillLevelFromPrincipal.IsAuthorized())
                            return UserCareerPermission.ShowAlwaysSkillLevelFromPrincipal.Key + " is not authorized";
                    }

                    if (pr.PropertyInfo!.Name == nameof(UserSkillEntity.SkillLevelFromTalent))
                    {
                        if (!UserCareerPermission.ShowAlwaysSkillLevelFromTalent.IsAuthorized())
                            return UserCareerPermission.ShowAlwaysSkillLevelFromTalent.Key + " is not authorized";
                    }
                }

                return null;
            };

            QueryLogic.Expressions.RegisterWithParameter(
                (UserEntity u, Lite<SkillEntity> sk) => u.UserSkills().SingleOrDefaultEx(sl => sl.Skill.Is(sk)), "UserSkill",
                qt => SkillLogic.SkillCache.Value.Select(a => a.ToLite()));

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

