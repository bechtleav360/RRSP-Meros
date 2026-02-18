using Meros.Career.CheckIn;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Engine.Sync;
using Signum.Mailing;
using Signum.Mailing.Templates;
using System.Collections.Frozen;
using System.Globalization;

namespace Meros.Career;

public static class CareerLogic
{
    [AutoExpressionField]
    public static IQueryable<UserEntity> AssignedUsers(this RoleDefinitionEntity e) =>
        As.Expression(() => Database.Query<RoleAssignmentEntity>().Where(ura => ura.Role.Is(e) && ura.Status == RoleAssignmentStatus.Assigned).Select(a => a.User.Entity));

    [AutoExpressionField]
    public static IQueryable<UserEntity> InterestedUsers(this RoleDefinitionEntity e) =>
         As.Expression(() => Database.Query<RoleAssignmentEntity>().Where(ura => ura.Role.Is(e) && ura.Status == RoleAssignmentStatus.Interested).Select(a => a.User.Entity));


    [AutoExpressionField]
    public static IQueryable<CareerPathStepEntity> CareerPathSteps(this CareerPathEntity cp) =>
        As.Expression(() => Database.Query<CareerPathStepEntity>().Where(a => a.Career.Is(cp)));

    [AutoExpressionField]
    public static IQueryable<CareerPathEntity> CareerPaths(this SkillEntity skill) =>
        As.Expression(() => Database.Query<CareerPathEntity>().Where(a => a.Skills.Any(s => s.Skill.Is(skill))));

    [AutoExpressionField]
    public static IQueryable<CareerSpecializationEntity> CareerSpecializations(this SkillEntity skill) =>
    As.Expression(() => Database.Query<CareerSpecializationEntity>().Where(a => a.Skills.Any(s => s.Skill.Is(skill))));


    public static ResetLazy<FrozenDictionary<Lite<PracticeEntity>, PracticeEntity>> PracticeCache;
    public static ResetLazy<FrozenDictionary<Lite<CareerPathEntity>, CareerPathEntity>> CareerPathCache;
    public static ResetLazy<FrozenDictionary<Lite<CareerSpecializationEntity>, CareerSpecializationEntity>> CareerSpecializationCache;

    public static Func<string?> GetEncryptedApplicationName;
    public static Action<string?> SetEncryptedApplicationName;

    public static void Start(SchemaBuilder sb, Func<string?> getUserCarrer, Action<string?> setUserCarrerConfig)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        GetEncryptedApplicationName = getUserCarrer;
        SetEncryptedApplicationName = setUserCarrerConfig;

        sb.Include<OrganizationalUnitEntity>()
              .WithSave(OrganizationalUnitOperation.Save)
              .WithDelete(OrganizationalUnitOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Name,
              });

        QueryLogic.Expressions.Register((RoleDefinitionEntity r) => r.AssignedUsers(), () => $"{typeof(UserEntity).NicePluralName()} ({RoleAssignmentStatus.Assigned.NiceToString()})");
        QueryLogic.Expressions.Register((RoleDefinitionEntity r) => r.InterestedUsers(), () => $"{typeof(UserEntity).NicePluralName()} ({RoleAssignmentStatus.Interested.NiceToString()})");

        sb.Include<RoleAssignmentEntity>()
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.CreationDate,
                  e.User,
                  e.Role,
                  e.Scope,
                  e.Status,
                  e.FromDate,
                  e.ToDate
              });

        RoleAssignmentGraph.Register();

        sb.Include<PracticeEntity>()
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.ShortName,
                  e.FullName,
                  e.OrganizationalUnit,
                  e.PrincipalForNotifications,
                  e.State
              });

        PracticeGraph.Register();

        sb.Include<RoleDefinitionEntity>()
              .WithSave(RoleDefinitionOperation.Save)
              .WithDelete(RoleDefinitionOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Name,
                  e.Type,
                  e.Scope,
                  e.MaxHours,
                  e.AssignmentDuration,
              });

        sb.Include<SalaryRangeEntity>()
              .WithSave(SalaryRangeOperation.Save)
              .WithDelete(SalaryRangeOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.MinSalary,
                  e.MaxSalary,
              });

        sb.Include<CareerSkillGroupEntity>()
                  .WithSave(CareerSkillGroupOperation.Save)
                  .WithDelete(CareerSkillGroupOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name
                  });

        sb.Include<CareerPathEntity>()
              .WithExpressionFrom((SkillEntity s) => s.CareerPaths())
              .WithUniqueIndexMList(path => path.Skills, mle => new { mle.Parent, mle.Element })
              .WithSave(CareerPathOperation.Save, (e, args) =>
              {
                  e.Save();

                  Database.MListQuery((CareerPathStepEntity e) => e.SkillLevels)
                  .Where(mle => mle.Parent.Career.Is(e) && !((CareerPathEntity)mle.Parent.Career.Entity).Skills.Any(ss => ss.Skill.Is(mle.Element.Skill)))
                  .UnsafeDeleteMList();
              })
              .WithDelete(CareerPathOperation.Delete, (cp, args) => { cp.CareerPathSteps().UnsafeDelete(); cp.Delete(); })
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Name,
                  e.OrganizationalUnit,
              });

        sb.Include<CareerSpecializationEntity>()
                  .WithExpressionFrom((SkillEntity s) => s.CareerSpecializations())
                  .WithSave(CareerSpecializationOperation.Save, (e, args) =>
                  {
                      e.Save();

                      Database.MListQuery((CareerPathStepEntity e) => e.SkillLevels)
                      .Where(mle => mle.Parent.Career.Is(e) && !((CareerSpecializationEntity)mle.Parent.Career.Entity).Skills.Any(ss => ss.Skill.Is(mle.Element.Skill)))
                      .UnsafeDeleteMList();
                  })
                  .WithDelete(CareerSpecializationOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.CareerPath
                  });

        CareerPathCache = sb.GlobalLazy(() => Database.Query<CareerPathEntity>().ToFrozenDictionaryEx(a => a.ToLite()), new InvalidateWith(typeof(CareerPathEntity)));
        CareerSpecializationCache = sb.GlobalLazy(() => Database.Query<CareerSpecializationEntity>().ToFrozenDictionaryEx(a => a.ToLite()), new InvalidateWith(typeof(CareerSpecializationEntity)));
        PracticeCache = sb.GlobalLazy(() => Database.Query<PracticeEntity>().ToFrozenDictionaryEx(a => a.ToLite()), new InvalidateWith(typeof(PracticeEntity)));

        sb.Include<CareerPathStepEntity>()
            .WithLiteModel(cs => new CareerPathStepLiteModel { CareerPath = cs.Career, Step = cs.Step })
            .WithUniqueIndex(a => new { a.Step, a.Career })
            .WithUniqueIndexMList(a => a.SkillLevels, mle => new { mle.Parent, mle.Element.Skill })
            .WithExpressionFrom((CareerPathEntity cp) => cp.CareerPathSteps())
            .WithExpressionWithParameter(ExperienceMessage.Skill, qt => SkillLogic.SkillCache.Value.Select(a => a.ToLite()), (cp, sk) => cp.SkillLevels.SingleOrDefaultEx(sl => sl.Skill.Is(sk))!.Level)
            .WithSave(CareerPathStepOperation.Save)
            .WithDelete(CareerPathStepOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Career,
                e.Step,
            });

        new Graph<UserEntity>.Execute(UserCareerOperation.ChangeKey)
        {
            CanBeModified = true,
            Execute = (e, args) =>
            {
                e.Save();
                var protocols = args.GetArg<List<CheckInEntity>>();

                foreach (var item in protocols)
                {
                    item.Execute(CheckInOperation.Save);
                }
            },
        }.Register();

        PropertyAuthLogic.SetMaxAutomaticUpgrade(PropertyRoute.Construct((UserEntity u) => u.Mixin<UserCareerMixin>().ReceiverFromRolesInterest), PropertyAllowed.None);
        PermissionLogic.RegisterTypes(typeof(UserCareerPermission));

        EmailModelLogic.RegisterEmailModel<InterestedToRoleEmailModel>(() => new EmailTemplateEntity
        {
            DisableAuthorization = true,
            MessageFormat = EmailMessageFormat.HtmlComplex,
            Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
            {
                Subject = "Talent @[User] is interested in @[Role]",
                Text = """
                    <p>Talent @[User] is interested in the @[Role]</p>
                    <p>Check the <a href="@[g:UrlLeft]/view/roleAssignment/@[Entity.Id]/">Role Assignment</a> to get more information.</p>
                    """,
            }).ToMList()
        });

        EmailModelLogic.RegisterEmailModel<RoleAssignmentStatusChangedEmailModel>(() => new EmailTemplateEntity
        {
            DisableAuthorization = true,
            MessageFormat = EmailMessageFormat.HtmlComplex,
            Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
            {
                Subject = "@[Role.Type] is @[Status]",
                Text = """
                    <p>
                    <!--@if[Status=Assigned]-->Congratulations! Your request for the role <a href="@[g:UrlLeft]/view/roleAssignment/@[Entity.Id]/">@[Role]</a> has been accepted.<!--@endif-->
                    <!--@if[Status=Rejected]-->Sorry! Your interest request for the role <a href="@[g:UrlLeft]/view/roleAssignment/@[Entity.Id]/">@[Role]</a> has been rejected.<!--@endif-->
                    <!--@if[Status=Finished]-->Your role <a href="@[g:UrlLeft]/view/roleAssignment/@[Entity.Id]/">@[Role]</a> has been marked as finished. <!--@endif-->
                    </p>
                    """,
            }).ToMList()
        });
    }

    public static CareerPathEntity RetrieveFromCache(this Lite<CareerPathEntity> lite) => CareerPathCache.Value.GetOrThrow(lite);
    public static CareerSpecializationEntity RetrieveFromCache(this Lite<CareerSpecializationEntity> lite) => CareerSpecializationCache.Value.GetOrThrow(lite);

    public static PracticeEntity RetrieveFromCache(this Lite<PracticeEntity> lite) => PracticeCache.Value.GetOrThrow(lite);
}


public class PracticeGraph : Graph<PracticeEntity, PracticeState>
{
    public static void Register()
    {
        GetState = f => f.State;

        new Execute(PracticeOperation.Save)
        {
            FromStates = { PracticeState.New },
            ToStates = { PracticeState.Active },
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) =>
            {
                e.State = PracticeState.Active;
            },
        }.Register();

        new Execute(PracticeOperation.Deactivate)
        {
            FromStates = { PracticeState.Active },
            ToStates = { PracticeState.Deactivated },
            Execute = (e, _) =>
            {
                e.State = PracticeState.Deactivated;
            },
        }.Register();

        new Execute(PracticeOperation.Reactivate)
        {
            FromStates = { PracticeState.Deactivated },
            ToStates = { PracticeState.Active },
            Execute = (e, _) =>
            {
                e.State = PracticeState.Active;
            },
        }.Register();

        new Delete(PracticeOperation.Delete)
        {
            FromStates = { PracticeState.Active, PracticeState.Deactivated },
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}

public class RoleAssignmentGraph : Graph<RoleAssignmentEntity>
{
    public static void Register()
    {
        new Execute(RoleAssignmentOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) =>
            {
                RoleAssignmentStatus? oldStatus = !e.IsNew ? e.InDB(a => a.Status) : null;
                e.Save();
                if (oldStatus != e.Status)
                {
                    EmailModel<RoleAssignmentEntity> model = e.Status == RoleAssignmentStatus.Interested ? new InterestedToRoleEmailModel(e) :
                        new RoleAssignmentStatusChangedEmailModel(e);
                    var email = model.CreateEmailMessage(CultureInfo.GetCultureInfo("de-DE")).SingleEx();
                    email.SendMailAsync();
                }
            },
        }.Register();

        new Delete(RoleAssignmentOperation.Delete)
        {
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}

public class RoleAssignmentStatusChangedEmailModel : EmailModel<RoleAssignmentEntity>
{
    public RoleAssignmentStatusChangedEmailModel(RoleAssignmentEntity entity) : base(entity)
    {
    }

    public override List<EmailOwnerRecipientData> GetRecipients()
    {
        return [new EmailOwnerRecipientData(Entity.User.Retrieve().EmailOwnerData)];
    }
}

public class InterestedToRoleEmailModel : EmailModel<RoleAssignmentEntity>
{
    public InterestedToRoleEmailModel(RoleAssignmentEntity entity) : base(entity)
    {
    }

    public override List<EmailOwnerRecipientData> GetRecipients()
    {
        using (AuthLogic.Disable())
            return Database.Query<UserEntity>().Where(u => u.Mixin<UserCareerMixin>().ReceiverFromRolesInterest).Select(u => new EmailOwnerRecipientData(u.EmailOwnerData)).ToList();
    }
}
