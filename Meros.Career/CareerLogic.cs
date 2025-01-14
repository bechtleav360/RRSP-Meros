using Azure.Storage.Blobs.Models;
using Meros.Career.CheckIn;
using Signum.Authorization;
using Signum.Engine.Sync;
using System.Collections.Frozen;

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
    public static IQueryable<CareerPathStepEntity> CareerPathRanges(this CareerPathEntity cp) =>
        As.Expression(() => Database.Query<CareerPathStepEntity>().Where(a => a.CareerPath.Is(cp)));

    [AutoExpressionField]
    public static IQueryable<CareerPathEntity> CareerPaths(this SkillEntity skill) =>
        As.Expression(() => Database.Query<CareerPathEntity>().Where(a => a.SpecificSkills.Any(ss => ss.Skill.Is(skill))));


    public static ResetLazy<FrozenDictionary<Lite<PracticeEntity>, PracticeEntity>> PracticeCache;
    public static ResetLazy<FrozenDictionary<Lite<CareerPathEntity>, CareerPathEntity>> CareerPathCache;

    public static Func<string?> GetEncryptedApplicationName;
    public static Action<string?> SetEncryptedApplicationName;

    public static void Start(SchemaBuilder sb, Func<string?> getUserCarrer, Action<string?> setUserCarrerConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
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
                  .WithSave(RoleAssignmentOperation.Save)
                  .WithDelete(RoleAssignmentOperation.Delete)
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
            
            sb.Include<PracticeEntity>()
                  .WithSave(PracticeOperation.Save)
                  .WithDelete(PracticeOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.ShortName,
                      e.FullName,
                      e.OrganizationalUnit,
                      e.PrincipalForNotifications,
                  });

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

            sb.Include<CareerPathEntity>()
                  .WithExpressionFrom((SkillEntity s) => s.CareerPaths())
                  .WithUniqueIndexMList(path => path.SpecificSkills, mle => new { mle.Parent, mle.Element.Skill })
                  .WithSave(CareerPathOperation.Save, (e, args) =>
                  {
                      e.Save();

                      Database.MListQuery((CareerPathStepEntity e) => e.SkillLevels)
                      .Where(mle => mle.Parent.CareerPath.Is(e) && !mle.Element.Skill.IsGeneral && !mle.Parent.CareerPath.Entity.SpecificSkills.Select(ss => ss.Skill).Contains(mle.Element.Skill.ToLite()))
                      .UnsafeDeleteMList();
                  })
                  .WithDelete(CareerPathOperation.Delete, (cp, args) => { cp.CareerPathRanges().UnsafeDelete(); cp.Delete(); })
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.OrganizationalUnit,
                      e.RelatedToPractice,
                  });

            CareerPathCache = sb.GlobalLazy(() => Database.Query<CareerPathEntity>().ToFrozenDictionaryEx(a => a.ToLite()), new InvalidateWith(typeof(CareerPathEntity)));
            PracticeCache = sb.GlobalLazy(() => Database.Query<PracticeEntity>().ToFrozenDictionaryEx(a => a.ToLite()), new InvalidateWith(typeof(PracticeEntity)));

            sb.Include<CareerPathStepEntity>()
                .WithLiteModel(cs => new  CareerPathStepLiteModel{ CareerPath = cs.CareerPath, Step = cs.Step })
                .WithUniqueIndex(a => new { a.Step, a.CareerPath })
                .WithUniqueIndexMList(a => a.SkillLevels, mle => new { mle.Parent, mle.Element.Skill })
                .WithExpressionFrom((CareerPathEntity cp) => cp.CareerPathRanges())
                .WithSave(CareerPathStepOperation.Save)
                .WithDelete(CareerPathStepOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.CareerPath,
                    e.Step,
                });

            QueryLogic.Expressions.RegisterWithParameter(
                (CareerPathStepEntity sr, Lite<SkillEntity> sk) => sr.SkillLevels.SingleOrDefaultEx(sl => sl.Skill.Is(sk))!.Level, "Skill",
                qt => SkillLogic.SkillCache.Value.Select(a => a.ToLite()));


            new Graph<UserEntity>.Execute(UserCareerOperation.ChangeKey)
            {
                CanBeModified = true,
                Execute = (e, args) => {
                    e.Save();
                    var protocols = args.GetArg<List<CheckInEntity>>();

                    foreach (var item in protocols)
                    {
                        item.Execute(CheckInOperation.Save);
                    }
                },
            }.Register();

            PermissionLogic.RegisterTypes(typeof(UserCareerPermission));
        }
    }

    public static CareerPathEntity RetrieveFromCache(this Lite<CareerPathEntity> lite) => CareerPathCache.Value.GetOrThrow(lite);
    public static PracticeEntity RetrieveFromCache(this Lite<PracticeEntity> lite) => PracticeCache.Value.GetOrThrow(lite);
}
