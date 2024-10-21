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
using Signum.Mailing;
using Signum.Mailing.Templates;
using Signum.UserAssets.Queries;

namespace Meros.Career;

public static class SkillLogic
{
    [AutoExpressionField]
    public static IQueryable<UserSkillEntity> UserSkills(this UserEntity e) =>
        As.Expression(() => Database.Query<UserSkillEntity>().Where(a => a.User.Is(e)));

    [AutoExpressionField]
    public static IQueryable<UserSkillEntity> UserSkills(this SkillEntity s) =>
        As.Expression(() => Database.Query<UserSkillEntity>().Where(a => a.Skill.Is(s)));

    [AutoExpressionField]
    public static IQueryable<UserTrainingEntity> UserTrainings(this TrainingEntity t) =>
      As.Expression(() => Database.Query<UserTrainingEntity>().Where(a => a.Training.Is(t)));

    [AutoExpressionField]
    public static IQueryable<UserTrainingEntity> UserTrainings(this UserEntity u) =>
  As.Expression(() => Database.Query<UserTrainingEntity>().Where(a => a.User.Is(u)));


    [AutoExpressionField]
    public static IQueryable<UserCertificateEntity> UserCertificates(this CertificateEntity t) =>
  As.Expression(() => Database.Query<UserCertificateEntity>().Where(a => a.Certificate.Is(t)));

    [AutoExpressionField]
    public static IQueryable<UserCertificateEntity> UserCertificates(this UserEntity u) =>
  As.Expression(() => Database.Query<UserCertificateEntity>().Where(a => a.User.Is(u)));


    public static ResetLazy<HashSet<SkillEntity>> SkillCache;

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
                    e.Name,
                });
          sb.Include<SkillAlternativesGroupEntity>()
                .WithSave(SkillAlternativesGroupOperation.Save)
                .WithDelete(SkillAlternativesGroupOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                });


            sb.Include<SkillEntity>()
                .WithUniqueIndex(s => new { s.Name })
                .WithUniqueIndexMList(sk => sk.LevelDescriptions, mle => new { mle.Parent, mle.Element.Level, mle.Element.Practice })
                .WithLiteModel(sk => new SkillLiteModel { Name = sk.Name, IsGeneral = sk.IsGeneral, NumLevels = sk.NumLevels })
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Description,
                    e.IsGeneral,
                    e.NumLevels,
                    e.State,
                });



            SkillGraph.Register();

            SkillCache = sb.GlobalLazy(() => Database.Query<SkillEntity>().ToHashSet(), new InvalidateWith(typeof(SkillEntity)));

            sb.Include<UserSkillEntity>()
                .WithUniqueIndex(us => new { us.User, us.Skill })
                .WithExpressionFrom((UserEntity u) => u.UserSkills())
                .WithExpressionFrom((SkillEntity u) => u.UserSkills())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.Skill,
                    e.SkillLevel
                });

            UserSkillGraph.Register();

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

            QueryLogic.Expressions.RegisterWithParameter(
                (UserEntity u, Lite<SkillEntity> sk) => u.UserSkills().SingleOrDefaultEx(sl => sl.Skill.Is(sk)), "UserSkill",
                qt => SkillLogic.SkillCache.Value.Select(a => a.ToLite()));

            sb.Include<CertificateEntity>()
              .WithUniqueIndexMList(a => a.SkillLevels, mle => new { mle.Parent, mle.Element.Skill })
              .WithSave(CertificateOperation.Save, (c, args) =>
              {
                  c.Save();
                  var users = c.UserCertificates().Select(uc => uc.User).ToList();
                  users.ForEach(u => CreateMissingUserSkills(u, c.SkillLevels));
              })
              .WithDelete(CertificateOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Name,
                  e.Issuer,
                  e.ExamPrice,
                  e.Level,
                  e.Role,
                  e.Product,
                  e.Subject,
                  e.RenewalFrequency,
                  e.LastUpdated,
                  e.Url,
              });


            new Graph<TrainingEntity>.ConstructFrom<CertificateEntity>(CertificateOperation.ConvertInTraining)
            {
                Construct = (e, _) => 
                {
                    var training = new TrainingEntity
                    {
                        Name = e.Name,
                        Issuer = e.Issuer,
                        Description = e.Description,
                        Price = e.ExamPrice,
                        Url = e.Url,
                        SkillLevels = e.SkillLevels.Select(a => a.Clone()).ToMList()
                    }.Execute(TrainingOperation.Save);

                    e.UserCertificates().Select(a => new UserTrainingEntity
                    {
                        AssistanceCertificateFile = a.CertificateFile,
                        Notes = a.Notes,
                        Training = training.ToLite(),
                        Date = a.Date,
                        User = a.User,
                    }).UnsafeInsert();

                    e.UserCertificates().UnsafeDelete();
                    e.Delete();

                    return training;
                },
            }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

        

            sb.Include<UserCertificateEntity>()
                 .WithSave(UserCertificateOperation.Save, (e, args) => CreateMissingUserSkills(e.User, e.Certificate.Retrieve().SkillLevels))
                 .WithDelete(UserCertificateOperation.Delete)
                 .WithExpressionFrom((UserEntity u) => u.UserCertificates())
                 .WithExpressionFrom((CertificateEntity c) => c.UserCertificates())
                 .WithQuery(() => e => new
                 {
                     Entity = e,
                     e.Id,
                     e.User,
                     e.Certificate,
                     e.Date,
                     e.ExpireDate,
                     e.CetificationCode,
                     e.CertificateFile,
                 });

            sb.Include<TrainingEntity>()
                .WithUniqueIndexMList(a => a.SkillLevels, mle => new { mle.Parent, mle.Element.Skill })
                .WithSave(TrainingOperation.Save)
                .WithDelete(TrainingOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Type,
                    e.Issuer,
                    e.Duration,
                    e.Price,
                    e.Url,
                });

            new Graph<CertificateEntity>.ConstructFrom<TrainingEntity>(TrainingOperation.ConvertInCertificate)
            {
                Construct = (e, _) =>
                {
                    var certificate = new CertificateEntity
                    {
                        Name = e.Name,
                        Issuer = e.Issuer,
                        Description = e.Description,
                        ExamPrice = e.Price,
                        Url = e.Url,
                        SkillLevels = e.SkillLevels.Select(a => a.Clone()).ToMList()
                    }.Execute(CertificateOperation.Save);

                    e.UserTrainings().Select(a => new UserCertificateEntity
                    {
                        CertificateFile = a.AssistanceCertificateFile,
                        Notes = a.Notes,
                        Certificate = certificate.ToLite(),
                        Date = a.Date,
                        User = a.User,
                    }).UnsafeInsert();

                    e.UserTrainings().UnsafeDelete();
                    e.Delete();

                    return certificate;
                },
            }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

            sb.Include<UserTrainingEntity>()
                 .WithSave(UserTrainingOperation.Save, (e, args) => CreateMissingUserSkills(e.User, e.Training.Retrieve().SkillLevels))
                 .WithDelete(UserTrainingOperation.Delete)
                 .WithExpressionFrom((UserEntity u) => u.UserTrainings())
                 .WithExpressionFrom((TrainingEntity c) => c.UserTrainings())
                 .WithQuery(() => e => new
                 {
                     Entity = e,
                     e.Id,
                     e.User,
                     e.Training,
                     e.Date,
                     e.AssistanceCertificateFile,
                 });

            sb.Include<ExperienceEntity>()
                .WithUniqueIndexMList(a => a.UsedSkills, mle => new { mle.Parent, mle.Element.Skill })
                .WithSave(ExperienceOperation.Save, (e, args) => CreateMissingUserSkills(e.User, e.UsedSkills))
                .WithDelete(ExperienceOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.ProjectName,
                    e.Customer,
                    e.From,
                    e.To,
                });

            FileTypeLogic.Register(SkillCertificateFileType.Certificate, skillCertificateFolder);

            EmailModelLogic.RegisterEmailModel<UserEvaluationStartedEmailModel>(() => new EmailTemplateEntity
            {
                DisableAuthorization = true,
                Recipients =
                {
                    new EmailTemplateRecipientEmbedded
                    {
                        Kind = EmailRecipientKind.To,
                        Token = new QueryTokenEmbedded($"Entity.{nameof(UserEntity.EmailOwnerData)}"),
                    },
                    new EmailTemplateRecipientEmbedded
                    {
                        Kind = EmailRecipientKind.Cc,
                        Token = new QueryTokenEmbedded($"Entity.Practice.PracticeLead"),
                    }
                },

                Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
                {
                    Subject = "Skill evaluation requested",
                    Text = Encoding.UTF8.GetString(typeof(SkillLogic).Assembly.GetManifestResourceStream("Meros.Carrers.UserEvaluationStartedEmail.html")!.ReadAllBytes()),
                }).ToMList()
            });

            EmailModelLogic.RegisterEmailModel<UserEvaluationCompletedEmailModel>(() => new EmailTemplateEntity
            {
                DisableAuthorization = true,
                Recipients =
                {
                    new EmailTemplateRecipientEmbedded
                    {
                        Kind = EmailRecipientKind.To,
                        Token = new QueryTokenEmbedded($"Entity.Practice.{nameof(UserEntity.EmailOwnerData)}"),
                    },
                    new EmailTemplateRecipientEmbedded
                    {
                        Kind = EmailRecipientKind.Cc,
                        Token = new QueryTokenEmbedded($"Entity.Practice.PracticeLead"),
                    }
                },

                Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
                {
                    Subject = "@[Entity] has completed skill evaluation",
                    Text = Encoding.UTF8.GetString(typeof(SkillLogic).Assembly.GetManifestResourceStream("Meros.Carrers.UserEvaluationFinishedEmail.html")!.ReadAllBytes()),
                }).ToMList()
            });

            UserEvaluatonGraph.Register();
        }
    }

    static void CreateMissingUserSkills(Lite<UserEntity> user, IEnumerable<SkillLevelEmbedded> levels)
    {
        var skills = levels.Select(a => a.Skill).ToList();

        var result = Database.Query<UserSkillEntity>().Where(a => a.User.Is(user) && skills.Contains(a.Skill))
            .ToDictionary(a => a.Skill);

        var remaining = levels
            .Where(a => !result.ContainsKey(a.Skill))
            .ToList();

        if (PropertyAuthLogic.GetAllowedFor(PropertyRoute.Construct((UserSkillEntity us) => us.SkillLevel), PropertyAllowed.Write) == null)
            remaining.Select(a => new UserSkillEntity
            {
                User = user,
                Skill = a.Skill,
                SkillLevel = a.Level
            }).ToList().ForEach(a => a.Execute(UserSkillOperation.Save));

        else if (PropertyAuthLogic.GetAllowedFor(PropertyRoute.Construct((UserSkillEntity us) => us.SkillLevelFromTalent), PropertyAllowed.Write) == null)
            remaining.Select(a => new UserSkillEntity
            {
                User = user,
                Skill = a.Skill,
                SkillLevelFromTalent = a.Level,
                TalentAnswered = true,
            }).ToList().ForEach(a => a.Execute(UserSkillOperation.Save));
    }
}


public class SkillGraph : Graph<SkillEntity, SkillState>
{
    public static void Register()
    {
        GetState = f => f.State;

        new Graph<SkillEntity>.Execute(SkillOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => { },
        }.Register();

        new Execute(SkillOperation.Publish)
        {
            FromStates = { SkillState.Draft },
            ToStates = { SkillState.Published },
            Execute = (e, _) => { },
        }.Register();

        new Execute(SkillOperation.BackToDraft)
        {
            FromStates = { SkillState.Published },
            ToStates = { SkillState.Draft },
            Execute = (e, _) => { },
        }.Register();

        new Graph<SkillEntity>.Execute(SkillOperation.DeleteSimilarAndKeepThis)
        {
            CanExecute = s => Database.Query<SkillEntity>().Any(a => !a.Is(s) && a.Name == s.Name) ? null : "Only skill with this name",
            Execute = (s, _) =>
            {
                var others = Database.Query<SkillEntity>().Where(a => !a.Is(s) && a.Name == s.Name).ToList();

                foreach (var o in others)
                {
                    o.LevelDescriptions.Clear();
                    o.Save();


                    Database.MListQuery((CertificateEntity e) => e.SkillLevels).Where(mle => mle.Element.Skill.Is(o) && mle.Parent.SkillLevels.Any(sl => sl.Skill.Is(s))).UnsafeDeleteMList();
                    Database.MListQuery((TrainingEntity e) => e.SkillLevels).Where(mle => mle.Element.Skill.Is(o) && mle.Parent.SkillLevels.Any(sl => sl.Skill.Is(s))).UnsafeDeleteMList();
                    Database.MListQuery((ExperienceEntity e) => e.UsedSkills).Where(mle => mle.Element.Skill.Is(o) && mle.Parent.UsedSkills.Any(sl => sl.Skill.Is(s))).UnsafeDeleteMList();
                    Administrator.MoveAllForeignKeys(o.ToLite(), s.ToLite());

                    o.Delete();
                }
            },
        }.Register();

        new Graph<SkillEntity>.Delete(SkillOperation.Delete)
        {
            Delete = (s, _) => {

                Database.MListQuery((CareerPathEntity cp) => cp.SpecificSkills).Where(a => a.Element.Skill.Is(s)).UnsafeDeleteMList();
                Database.MListQuery((CareerPathStepEntity cp) => cp.SkillLevels).Where(a => a.Element.Skill.Is(s)).UnsafeDeleteMList();
                //UserSkills, Trainings and Certificates should be removed manually
                s.Delete();
            },
        }.Register();
    }
}

public class UserSkillGraph : Graph<UserSkillEntity>
{
    public static void Register()
    {
        new Execute(UserSkillOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => { },
        }.Register();

        new Execute(UserSkillOperation.CopyTalent)
        {
            CanExecuteExpression = (e) => e.TalentAnswered ? null : "Talend did not answer yet",
            Execute = (e, args) =>
            {
                e.PrincipalAnswered = true;
                e.SkillLevelFromPrincipal = e.SkillLevelFromTalent;
                e.Save();
            }
        }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

        new Delete(UserSkillOperation.Delete)
        {
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}


public class UserEvaluatonGraph : Graph<UserEntity, SkillEvaluationStatus>
{
    public static void Register()
    {
        GetState = f => f.Mixin<UserCareerMixin>().SkillEvaluationStatus;
        Expression<Func<UserEntity, string?>> canExecuteExpression = e => e.State.InState(UserState.Active) ??
        (e.Mixin<UserCareerMixin>().CareerPaths.IsEmpty() ? ValidationMessage._0IsNotSet.NiceToString(Entity.NicePropertyName(() => e.Mixin<UserCareerMixin>().CareerPaths)) : null);

        new Execute(UserSkillEvaluationOperation.StartUserEvaluation)
        {
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.Idle },
            ToStates = { SkillEvaluationStatus.UserEvaluation },
            Execute = (user, _) =>
            {
                user.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.UserEvaluation;

                user.Save();

                new UserEvaluationStartedEmailModel(user).SendMailAsync();
            },
        }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

        new Execute(UserSkillEvaluationOperation.FinishUserEvaluation)
        {
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.UserEvaluation },
            ToStates = { SkillEvaluationStatus.PrincipalEvaluation },
            Execute = (user, _) =>
            {
                var mandatorySkills = Database.Query<SkillEntity>().Where(a => a.IsGeneral ||
                    user.InDB().SelectMany(u=>u.Mixin<UserCareerMixin>().CareerPaths).SelectMany(a => a.CareerPath.Entity.SpecificSkills).Select(ss => ss.Skill).Contains(a.ToLite())
                );

                var missingSkills = mandatorySkills.Where(s => !Database.Query<UserSkillEntity>().Any(a => a.User.Is(user) && a.Skill.Is(s) && a.TalentAnswered)).ToList();
                if (missingSkills.Any())
                    throw new InvalidOperationException("There are some skills not self-evaluated:" + missingSkills.CommaAnd(a => a.Name));

                user.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.PrincipalEvaluation;

                user.Save();

                new UserEvaluationCompletedEmailModel(user).SendMailAsync();
            },
        }.Register();

        new Execute(UserSkillEvaluationOperation.FinishPrincipalEvaluation)
        {
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.PrincipalEvaluation },
            ToStates = { SkillEvaluationStatus.Agreement },
            Execute = (user, _) =>
            {
                var mandatorySkills = Database.Query<SkillEntity>().Where(a => a.IsGeneral ||
                    user.InDB().SelectMany(u => u.Mixin<UserCareerMixin>().CareerPaths).SelectMany(a => a.CareerPath.Entity.SpecificSkills).Select(ss => ss.Skill).Contains(a.ToLite())
                );
                var missingSkills = mandatorySkills.Where(s => !Database.Query<UserSkillEntity>().Any(a => a.User.Is(user) && a.Skill.Is(s) && a.PrincipalAnswered)).ToList();
                if (missingSkills.Any())
                    throw new InvalidOperationException("There are many skills not yet evaluated by principal:" + missingSkills.CommaAnd(a => a.Name));

                Database.Query<UserSkillEntity>().Where(us => us.User.Is(user))
                    .Where(a => !a.IsConflict)
                    .UnsafeUpdate()
                    .Set(a => a.NewSkillLevel, a => a.SkillLevelFromPrincipal)
                    .Execute();

                user.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.Agreement;
            },
        }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

        new Execute(UserSkillEvaluationOperation.FinishAgreement)
        {
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.Agreement },
            ToStates = { SkillEvaluationStatus.Idle },
            Execute = (user, _) =>
            {
                Database.Query<UserSkillEntity>().Where(us => us.User.Is(user))
                    .Where(a => a.NewSkillLevel != null)
                    .UnsafeUpdate(a => a.SkillLevel, a => a.NewSkillLevel);

                Database.Query<UserSkillEntity>().Where(us => us.User.Is(user))
                .UnsafeUpdate()
                .Set(a => a.SkillLevelFromTalent, a => null)
                .Set(a => a.TalentAnswered, a => false)
                .Set(a => a.SkillLevelFromPrincipal, a => null)
                .Set(a => a.PrincipalAnswered, a => false)
                .Set(a => a.NewSkillLevel, a => null)
                .Execute();

                user.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.Idle;
            },
        }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

        new Execute(UserSkillEvaluationOperation.RestartEvaluation)
        {
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.UserEvaluation, SkillEvaluationStatus.PrincipalEvaluation, SkillEvaluationStatus.Agreement },
            ToStates = { SkillEvaluationStatus.Idle },
            Execute = (user, _) =>
            {
                user.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.Idle;
            },
        }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();
    }
}

