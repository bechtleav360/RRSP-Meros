using DocumentFormat.OpenXml.Packaging;
using SpreadSheet = DocumentFormat.OpenXml.Spreadsheet;
using DocumentFormat.OpenXml;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.DynamicQuery.Tokens;
using Signum.Files;
using System.IO;
using Signum.Excel;
using Microsoft.VisualStudio.Services.Common;
using DocumentFormat.OpenXml.Wordprocessing;
using System.Collections.Generic;
using DocumentFormat.OpenXml.Drawing.Diagrams;
using System.Text.RegularExpressions;
using System.Linq;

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
                .WithLiteModel(sg => new SkillGroupLiteModel { IsGeneral = sg.IsGeneral, Name = sg.Name })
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
                .WithUniqueIndex(s => new { s.Group, s.Name, s.SubName })
                .WithExpressionTo(s => s.CareerPaths())
                .WithLiteModel(sk => new SkillLiteModel { Group = sk.Group, Name = sk.Name, SubName = sk.SubName })
                .WithSave(SkillOperation.Save)
                .WithDelete(SkillOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.SubName,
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

            UserSkillEvaluaitonGraph.Register();
        }
    }
}


public class UserSkillEvaluaitonGraph : Graph<UserEntity, SkillEvaluationStatus>
{
    public static void Register()
    {
        GetState = f => f.Mixin<UserCareerMixin>().SkillEvaluationStatus;
        Expression<Func<UserEntity, string?>> canExecuteExpression = e => e.State.InState(UserState.Active) ??
        (e.Mixin<UserCareerMixin>().CareerPath == null ? ValidationMessage._0IsNotSet.NiceToString(Entity.NicePropertyName(() => e.Mixin<UserCareerMixin>().CareerPath)) : null);

        new Execute(UserSkillEvaluationOperation.StartUserEvaluation)
        {
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.Idle },
            ToStates = { SkillEvaluationStatus.UserEvaluation },
            Execute = (e, _) =>
            {
                e.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.UserEvaluation;
            },
        }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

        new Execute(UserSkillEvaluationOperation.FinishUserEvaluation)
        {
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.UserEvaluation },
            ToStates = { SkillEvaluationStatus.PrincipalEvaluation },
            Execute = (e, _) =>
            {
                var mandatorySkills = Database.Query<SkillEntity>().Where(a => a.Group.Entity.IsGeneral ||
                e.Mixin<UserCareerMixin>().CareerPath!.InDB().SelectMany(a => a.SpecificSkills).Contains(a.ToLite())
                );

                var missingSkills = mandatorySkills.Where(s => !Database.Query<UserSkillEntity>().Any(a => a.User.Is(UserEntity.Current) && a.Skill.Is(s) && a.SkillLevelFromTalent != null)).ToList();
                if (missingSkills.Any())
                    throw new InvalidOperationException("There are many skills not yet evaluated by talent:" + missingSkills.CommaAnd(a => a.Name));

                e.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.PrincipalEvaluation;
            },
        }.Register();

        new Execute(UserSkillEvaluationOperation.FinishPrincipalEvaluation)
        {
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.PrincipalEvaluation },
            ToStates = { SkillEvaluationStatus.Agreement },
            Execute = (e, _) =>
            {
                var mandatorySkills = Database.Query<SkillEntity>().Where(a => a.Group.Entity.IsGeneral ||
                e.Mixin<UserCareerMixin>().CareerPath!.InDB().SelectMany(a => a.SpecificSkills).Contains(a.ToLite())
                );

                var missingSkills = mandatorySkills.Where(s => !Database.Query<UserSkillEntity>().Any(a => a.User.Is(UserEntity.Current) && a.Skill.Is(s) && a.SkillLevelFromPrincipal != null)).ToList();
                if (missingSkills.Any())
                    throw new InvalidOperationException("There are many skills not yet evaluated by principal:" + missingSkills.CommaAnd(a => a.Name));

                e.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.Agreement;
            },
        }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

        new Execute(UserSkillEvaluationOperation.FinishAgreement)
        {
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.Agreement },
            ToStates = { SkillEvaluationStatus.Idle },
            Execute = (e, _) =>
            {
                var mandatorySkills = Database.Query<SkillEntity>().Where(a => a.Group.Entity.IsGeneral ||
                e.Mixin<UserCareerMixin>().CareerPath!.InDB().SelectMany(a => a.SpecificSkills).Contains(a.ToLite())
                );

                var missingSkills = mandatorySkills.Where(s => !Database.Query<UserSkillEntity>().Any(a => a.User.Is(UserEntity.Current) && a.Skill.Is(s) && a.NewSkillLevel != null)).ToList();
                if (missingSkills.Any())
                    throw new InvalidOperationException("There are many skills not yet with a new skill level:" + missingSkills.CommaAnd(a => a.Name));

                Database.Query<UserSkillEntity>().Where(us => us.User.Is(UserEntity.Current) && mandatorySkills.Contains(us.Skill))
                .UnsafeUpdate()
                .Set(a => a.SkillLevel, a => a.NewSkillLevel)
                .Set(a => a.SkillLevelFromPrincipal, a => null)
                .Set(a => a.SkillLevelFromTalent, a => null)
                .Set(a => a.NewSkillLevel, a => null)
                .Execute();

                e.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.Idle;
            },
        }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();
    }
}

