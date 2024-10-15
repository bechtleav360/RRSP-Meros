using Meros.Career.Protocol;
using Signum.Authorization;
using Signum.Engine.Sync;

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
    public static IQueryable<CareerPathRangeEntity> CareerPathRanges(this CareerPathEntity cp) =>
        As.Expression(() => Database.Query<CareerPathRangeEntity>().Where(a => a.CareerPath.Is(cp)));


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
                      e.Name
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
                      e.PracticeLead,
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
                  .WithUniqueIndexMList(a=>a.SkillLevels, mle => new { mle.Parent, mle.Element.Skill })
                  .WithSave(SalaryRangeOperation.Save)
                  .WithDelete(SalaryRangeOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.MinSalary,
                      e.MaxSalary,
                  });

            QueryLogic.Expressions.RegisterWithParameter(
                (SalaryRangeEntity sr, Lite<SkillEntity> sk) => sr.SkillLevels.SingleOrDefaultEx(sl => sl.Skill.Is(sk))!.Level, "Skill",
                qt => SkillLogic.SkillCache.Value.Where(a => a.IsGeneral).Select(a => a.ToLite()));

            sb.Include<CareerPathEntity>()
                  .WithUniqueIndexMList(path => path.SpecificSkills, mle => new { mle.Parent, mle.Element.Skill })
                  .WithSave(CareerPathOperation.Save, (e, args) =>
                  {
                      e.Save();

                      Database.MListQuery((CareerPathRangeEntity e) => e.SkillLevels)
                      .Where(mle => mle.Parent.CareerPath.Is(e) && !mle.Parent.CareerPath.Entity.SpecificSkills.Select(ss => ss.Skill).Contains(mle.Element.Skill.ToLite()))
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

            sb.Include<CareerPathRangeEntity>()
                .WithUniqueIndex(a => new { a.SalaryRange, a.CareerPath, a.SubStep })
                .WithUniqueIndexMList(a => a.SkillLevels, mle => new { mle.Parent, mle.Element.Skill })
                .WithExpressionFrom((CareerPathEntity cp) => cp.CareerPathRanges())
                .WithSave(CareerPathRangeOperation.Save)
                .WithDelete(CareerPathRangeOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.CareerPath,
                    e.SalaryRange,
                    e.SubStep,
                });

            QueryLogic.Expressions.RegisterWithParameter(
                (CareerPathRangeEntity sr, Lite<SkillEntity> sk) => sr.SkillLevels.SingleOrDefaultEx(sl => sl.Skill.Is(sk))!.Level, "Skill",
                qt => SkillLogic.SkillCache.Value.Where(a => !a.IsGeneral).Select(a => a.ToLite()));


            new Graph<UserEntity>.Execute(UserCareerOperation.ChangeKey)
            {
                CanBeModified = true,
                Execute = (e, args) => {
                    e.Save();
                    var protocols = args.GetArg<List<ProtocolEntity>>();

                    foreach (var item in protocols)
                    {
                        item.Execute(ProtocolOperation.Save);
                    }
                },
            }.Register();

            PermissionLogic.RegisterTypes(typeof(UserCareerPermission));
        }
    }
}
