using DocumentFormat.OpenXml;
using Meros.Career.Agreement;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Files;
using Signum.Mailing;
using Signum.Mailing.Templates;
using Signum.UserAssets.Queries;
using System.Text.RegularExpressions;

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
    public static IQueryable<UserTrainingEntity> UserTrainings(this UserSkillEntity u) =>
        As.Expression(() => Database.Query<UserTrainingEntity>().Where(a => a.User.Is(u.User) && a.Training.Entity.SkillLevels.Any(a => a.Skill.Is(u.Skill))));


    [AutoExpressionField]
    public static IQueryable<UserCertificateEntity> UserCertificates(this CertificateEntity t) =>
        As.Expression(() => Database.Query<UserCertificateEntity>().Where(a => a.Certificate.Is(t)));

    [AutoExpressionField]
    public static IQueryable<UserCertificateEntity> UserCertificates(this UserEntity u) =>
        As.Expression(() => Database.Query<UserCertificateEntity>().Where(a => a.User.Is(u)));

    [AutoExpressionField]
    public static IQueryable<UserCertificateEntity> UserCertificates(this UserSkillEntity u) =>
        As.Expression(() => Database.Query<UserCertificateEntity>().Where(a => a.User.Is(u.User) && a.Certificate.Entity.SkillLevels.Any(a => a.Skill.Is(u.Skill))));

    [AutoExpressionField]
    public static IQueryable<ExperienceEntity> Experiences(this UserEntity u) =>
        As.Expression(() => Database.Query<ExperienceEntity>().Where(a => a.User.Is(u)));

    [AutoExpressionField]
    public static IQueryable<ExperienceEntity> Experiences(this UserSkillEntity u) =>
        As.Expression(() => Database.Query<ExperienceEntity>().Where(a => a.User.Is(u.User) && a.UsedSkills.Contains(u.Skill)));

    [AutoExpressionField]
    public static bool IsLevelSet(this UserSkillEntity u) => As.Expression(() => u.SkillLevel != null);

    public static ResetLazy<HashSet<SkillEntity>> SkillCache;

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm skillCertificateFolder)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<SkillGroupEntity>()
            .WithSave(SkillGroupOperation.Save)
            .WithDelete(SkillGroupOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                // e.Parent, // TODO: Enable again when needed
            });

        PermissionLogic.RegisterTypes(typeof(SkillPermission));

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
            .WithLiteModel(sk => new SkillLiteModel
            {
                Name = sk.Name,
                IsGeneral = sk.IsGeneral,
                NumLevels = sk.NumLevels,
                State = sk.State,
            })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.Description,
                e.IsGeneral,
                e.NumLevels,
                e.State,
                // e.ParentSkillGroup // TODO: Enable again when needed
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

        var ex = QueryLogic.Expressions.Register((UserSkillEntity u) => u.IsLevelSet());
        ex.ForceIsAllowed = () => null;
        ex.ForcePropertyRoute = new Box<PropertyRoute?>(null);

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

        var info = QueryLogic.Expressions.RegisterWithParameter(ExperienceMessage.Skill,
            qt => SkillLogic.SkillCache.Value.Select(a => a.ToLite()),
            (UserEntity u, Lite<SkillEntity> sk) => u.UserSkills().SingleOrDefaultEx(sl => sl.Skill.Is(sk)));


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
                    StartDate = a.Date,
                    EndDate = null,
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
             .WithExpressionFrom((UserSkillEntity c) => c.UserCertificates())
             .WithQuery(() => e => new
             {
                 Entity = e,
                 e.Id,
                 e.Date,
                 e.ExpireDate,
                 e.CetificationCode,
                 e.User,
                 e.Certificate,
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
                    Date = a.StartDate,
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
             .WithExpressionFrom((UserSkillEntity c) => c.UserTrainings())
             .WithQuery(() => e => new
             {
                 Entity = e,
                 e.Id,
                 e.StartDate,
                 e.EndDate,
                 e.User,
                 e.Training,
                 e.AssistanceCertificateFile,
             });

        sb.Include<ExperienceEntity>()
            .WithUniqueIndexMList(a => a.UsedSkills, mle => new { mle.Parent, mle.Element })
            .WithSave(ExperienceOperation.Save, (e, args) => CreateMissingUserSkills(e.User, e.UsedSkills.Select(skill => (skill, (int?)null)).ToList()))
            .WithDelete(ExperienceOperation.Delete)
            .WithExpressionFrom((UserEntity u) => u.Experiences())
            .WithExpressionFrom((UserSkillEntity c) => c.Experiences())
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
                    Token = new QueryTokenEmbedded($"Entity.Practice.PracticeLead.{nameof(UserEntity.EmailOwnerData)}"),
                }
            },

            Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
            {
                Subject = "Skill evaluation requested",
                Text = Encoding.UTF8.GetString(typeof(SkillLogic).Assembly.GetManifestResourceStream("Meros.Career.UserEvaluationStartedEmail.html")!.ReadAllBytes()),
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
                    Token = new QueryTokenEmbedded($"Entity.Practice.PrincipalForNotifications.{nameof(UserEntity.EmailOwnerData)}"),
                },
                new EmailTemplateRecipientEmbedded
                {
                    Kind = EmailRecipientKind.Cc,
                    Token = new QueryTokenEmbedded($"Entity.Practice.PracticeLead.{nameof(UserEntity.EmailOwnerData)}"),
                }
            },

            Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
            {
                Subject = "@[Entity] has completed skill evaluation",
                Text = Encoding.UTF8.GetString(typeof(SkillLogic).Assembly.GetManifestResourceStream("Meros.Career.UserEvaluationFinishedEmail.html")!.ReadAllBytes()),
            }).ToMList()
        });

        UserEvaluatonGraph.Register();
    }

    static void CreateMissingUserSkills(Lite<UserEntity> user, MList<SkillLevelEmbedded> levels) =>
        CreateMissingUserSkills(user, levels.Select(sl => (sl.Skill, (int?)sl.Level)).ToList());

    static void CreateMissingUserSkills(Lite<UserEntity> user, List<(SkillEntity skill, int? level)> levels)
    {
        var skills = levels.Select(a => a.skill).ToList();

        var result = Database.Query<UserSkillEntity>().Where(a => a.User.Is(user) && skills.Contains(a.Skill))
            .ToDictionary(a => a.Skill);

        var remaining = levels
            .Where(a => !result.ContainsKey(a.skill))
            .ToList();

        if (PropertyRoute.Construct((UserSkillEntity us) => us.SkillLevel).CanBeAllowedFor(PropertyAllowed.Write) == null)
            remaining.Select(a => new UserSkillEntity
            {
                User = user,
                Skill = a.skill,
                SkillLevel = a.level
            }).ToList().ForEach(a => a.Execute(UserSkillOperation.Save));

        else if (PropertyRoute.Construct((UserSkillEntity us) => us.SkillLevelFromTalent).CanBeAllowedFor(PropertyAllowed.Write) == null)
            remaining.Select(a => new UserSkillEntity
            {
                User = user,
                Skill = a.skill,
                SkillLevelFromTalent = a.level,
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

        new Execute(SkillOperation.Accept)
        {
            FromStates = { SkillState.Draft },
            ToStates = { SkillState.Accepted },
            Execute = (e, _) =>
            {
                e.State = SkillState.Accepted;
            },
        }.Register();

        new Execute(SkillOperation.Reject)
        {
            FromStates = { SkillState.Draft },
            ToStates = { SkillState.Rejected },
            Execute = (e, _) =>
            {
                e.State = SkillState.Rejected;
            },
        }.Register();

        new Execute(SkillOperation.Rollback)
        {
            FromStates = { SkillState.Accepted, SkillState.Rejected },
            ToStates = { SkillState.Draft },
            Execute = (e, _) =>
            {
                e.State = SkillState.Draft;
            },
        }.Register();

        new Graph<SkillEntity>.Delete(SkillOperation.Delete)
        {
            Delete = (s, _) =>
            {
                Database.MListQuery((CareerPathEntity cp) => cp.SpecificSkills).Where(a => a.Element.Skill.Is(s)).UnsafeDeleteMList();
                Database.MListQuery((CareerPathStepEntity cp) => cp.SkillLevels).Where(a => a.Element.Skill.Is(s)).UnsafeDeleteMList();
                Database.MListQuery((ExperienceEntity cp) => cp.UsedSkills).Where(a => a.Element.Is(s)).UnsafeDeleteMList();
                Database.MListQuery((CertificateEntity ce) => ce.SkillLevels).Where(a => a.Element.Skill.Is(s)).UnsafeDeleteMList();
                Database.MListQuery((TrainingEntity te) => te.SkillLevels).Where(a => a.Element.Skill.Is(s)).UnsafeDeleteMList();
                Database.MListQuery((AgreementTargetEntity at) => at.SkillLevels).Where(a => a.Element.Skill.Is(s)).UnsafeDeleteMList();
                Database.Query<UserSkillEntity>().Where(a => a.Skill.Is(s)).UnsafeDelete();
                Database.Query<SkillEntity>().Where(se => se.Id == s.Id).UnsafeDelete();
                //UserSkills, Trainings and Certificates should be removed manually
                // s.Delete();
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
        }.Register();

        new Execute(UserSkillEvaluationOperation.FinishUserEvaluation)
        {
            ForReadonlyEntity = true,
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.UserEvaluation },
            ToStates = { SkillEvaluationStatus.PrincipalEvaluation },
            Execute = (user, _) =>
            {
                using (AuthLogic.Disable())
                {
                    var mandatorySkills = Database.Query<SkillEntity>().Where(a => a.IsGeneral ||
                    user.InDB().SelectMany(u => u.Mixin<UserCareerMixin>().CareerPaths).SelectMany(a => a.CareerPath.Entity.SpecificSkills).Select(ss => ss.Skill).Contains(a.ToLite()));

                    var missingSkills = mandatorySkills.Where(s => !Database.Query<UserSkillEntity>().Any(a => a.User.Is(user) && a.Skill.Is(s) && a.TalentAnswered)).ToList();
                    if (missingSkills.Any())
                        throw new MissingSkillsException("There are some skills not self-evaluated:\n" + missingSkills.ToString(a => "* " + a.Name, "\n"));

                    user.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.PrincipalEvaluation;

                    user.Save();

                    new UserEvaluationCompletedEmailModel(user).SendMailAsync();
                }
            },
        }.Register();

        new Execute(UserSkillEvaluationOperation.FinishPrincipalEvaluation)
        {
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.PrincipalEvaluation },
            ToStates = { SkillEvaluationStatus.Alignment },
            Execute = (user, _) =>
            {
                var mandatorySkills = Database.Query<SkillEntity>().Where(a => a.IsGeneral ||
                    user.InDB().SelectMany(u => u.Mixin<UserCareerMixin>().CareerPaths).SelectMany(a => a.CareerPath.Entity.SpecificSkills).Select(ss => ss.Skill).Contains(a.ToLite())
                );
                var missingSkills = mandatorySkills.Where(s => !Database.Query<UserSkillEntity>().Any(a => a.User.Is(user) && a.Skill.Is(s) && a.PrincipalAnswered)).ToList();
                if (missingSkills.Any())
                    throw new MissingSkillsException("There are some skills not yet evaluated by principal:\n" + missingSkills.ToString(a => "* " + a.Name, "\n"));

                Database.Query<UserSkillEntity>().Where(us => us.User.Is(user))
                    .Where(a => !a.IsConflict)
                    .UnsafeUpdate()
                    .Set(a => a.NewSkillLevel, a => a.SkillLevelFromPrincipal)
                    .Execute();

                user.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.Alignment;
            },
        }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

        new Execute(UserSkillEvaluationOperation.FinishEvaluationAlignment)
        {
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.Alignment },
            ToStates = { SkillEvaluationStatus.Idle },
            Execute = (user, _) =>
            {
                var missingSkills = user.UserSkills().Where(a => a.IsConflict && a.NewSkillLevel == null).ToList();
                if (missingSkills.Any())
                    throw new MissingSkillsException("There are some skills with conflicts that have not been aligned: \n" + missingSkills.ToString(a => "* " + a.Skill.ToString(), "\n"));


                var userSkills = Database.Query<UserSkillEntity>().Where(us => us.User.Is(user));

                userSkills
                    .Where(a => !a.IsConflict && a.NewSkillLevel == null)
                    .UnsafeUpdate()
                    .Set(a => a.NewSkillLevel, a => a.SkillLevelFromPrincipal)
                    .Execute();

                userSkills
                    .UnsafeUpdate()
                    .Set(a => a.SkillLevelFromTalent, a => null)
                    .Set(a => a.TalentAnswered, a => false)
                    .Set(a => a.SkillLevelFromPrincipal, a => null)
                    .Set(a => a.PrincipalAnswered, a => false)
                    .Set(a => a.NewSkillLevel, a => null)
                    .Set(a => a.SkillLevel, a => a.NewSkillLevel ?? a.SkillLevel)
                    .Execute();

                user.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.Idle;
            },
        }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

        new Execute(UserSkillEvaluationOperation.RestartEvaluation)
        {
            CanExecuteExpression = canExecuteExpression,
            FromStates = { SkillEvaluationStatus.UserEvaluation, SkillEvaluationStatus.PrincipalEvaluation, SkillEvaluationStatus.Alignment },
            ToStates = { SkillEvaluationStatus.Idle },
            Execute = (user, _) =>
            {
                user.Mixin<UserCareerMixin>().SkillEvaluationStatus = SkillEvaluationStatus.Idle;
            },
        }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();
    }
}


[Serializable]
public class MissingSkillsException : Exception
{
    public MissingSkillsException(string message) : base(message) { }
}

public static class SkillMarkdownImporter
{
    public static SkillEntity ParseMarkdownContent(string markdown, string defaultName)
    {
        var skill = new SkillEntity
        {
            Name = defaultName,
            IsGeneral = false,
            State = SkillState.Draft,
            LevelDescriptions = new MList<SkillLevelDescriptionEmbedded>()
        };

        var lines = markdown.Split('\n');
        bool isDescription = false;
        int currentLevel = 0;
        var skillDescriptionBuilder = new System.Text.StringBuilder();
        var skillLevelDescriptionBuilder = new System.Text.StringBuilder();

        foreach (var line in lines)
        {
            var trimmedLine = line.Trim();

            // Parse Metadaten
            if (trimmedLine.StartsWith("# "))
            {
                skill.Name = trimmedLine.Substring(2).Trim();
                continue;
            }

            const string statusPrefix = "status:";
            // Parse Status
            if (trimmedLine.StartsWith(statusPrefix))
            {
                var statusStr = trimmedLine.Substring(statusPrefix.Length).Trim();
                skill.State = ParseSkillState(statusStr);
                isDescription = true;
                continue;
            }

            // Parse description section
            if (trimmedLine.Equals("## Skill Levels", StringComparison.OrdinalIgnoreCase))
            {
                isDescription = false;
                skillLevelDescriptionBuilder.Clear();
                continue;
            }

            // Parse level sections (e.g., "### Level 1" or "### 1")
            var levelMatch = Regex.Match(trimmedLine, @"^###\s+(?:Level\s)?(\d+)", RegexOptions.IgnoreCase);

            if (levelMatch.Success)
            {
                // Save previous level description before starting new one
                if (currentLevel > 0 && skillLevelDescriptionBuilder.Length > 0)
                {
                    skill.LevelDescriptions.Add(new SkillLevelDescriptionEmbedded
                    {
                        Level = currentLevel,
                        Description = skillLevelDescriptionBuilder.ToString().Trim()
                    });
                    skillLevelDescriptionBuilder.Clear();
                }
                currentLevel = int.Parse(levelMatch.Groups[1].Value);
                continue; // Skip to next line
            }

            if (string.IsNullOrWhiteSpace(trimmedLine))
                continue; // Skip empty lines

            // Collect content
            if (isDescription)
            {
                skillDescriptionBuilder.AppendLine(trimmedLine);
            }
            else
            {
                skillLevelDescriptionBuilder.AppendLine(trimmedLine);
            }
        }

        // save last level description
        if (currentLevel > 0 && skillLevelDescriptionBuilder.Length > 0)
        {
            skill.LevelDescriptions.Add(new SkillLevelDescriptionEmbedded
            {
                Level = currentLevel,
                Description = skillLevelDescriptionBuilder.ToString().Trim()
            });
        }

        skill.Description = skillDescriptionBuilder.ToString().Trim();
        skill.NumLevels = skill.LevelDescriptions.Count;

        return skill;
    }

    private static SkillState ParseSkillState(string statusStr)
    {
        return statusStr.ToLower() switch
        {
            "described" => SkillState.Accepted,
            "draft" => SkillState.Draft,
            _ => SkillState.Draft
        };
    }
}
