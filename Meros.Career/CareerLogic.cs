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
    public static IQueryable<CareerPathLevelEntity> Positions(this CareerPathEntity cp) =>
        As.Expression(() => Database.Query<CareerPathLevelEntity>().Where(a => a.CareerPath.Is(cp)));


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

            sb.Include<SalaryLevelEntity>()
                  .WithUniqueIndexMList(a=>a.SkillDegrees, mle => new { mle.Parent, mle.Element.Skill })
                  .WithSave(SalaryLevelOperation.Save)
                  .WithDelete(SalaryLevelOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.MinSalary,
                      e.MaxSalary,
                  });

            QueryLogic.Expressions.RegisterWithParameter(
                (SalaryLevelEntity sr, Lite<SkillEntity> sk) => sr.SkillDegrees.SingleOrDefaultEx(sl => sl.Skill.Is(sk))!.Degree, "Skill",
                qt => SkillLogic.SkillCache.Value.Where(a => a.IsGeneral).Select(a => a.ToLite()));

            sb.Include<CareerPathEntity>()
                  .WithUniqueIndexMList(path => path.SpecificSkills, mle => new { mle.Parent, mle.Element.Skill })
                  .WithSave(CareerPathOperation.Save)
                  .WithDelete(CareerPathOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.OrganizationalUnit,
                      e.RelatedToPractice,
                  });

            sb.Include<CareerPathLevelEntity>()
                .WithUniqueIndex(a => new { a.SalaryLevel, a.CareerPath })
                .WithExpressionFrom((CareerPathEntity cp) => cp.Positions())
                .WithSave(CareerPathLevelOperation.Save)
                .WithDelete(CareerPathLevelOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.CareerPath,
                    e.SalaryLevel,
                });

            QueryLogic.Expressions.RegisterWithParameter(
                (CareerPathLevelEntity sr, Lite<SkillEntity> sk) => sr.SkillDegrees.SingleOrDefaultEx(sl => sl.Skill.Is(sk))!.Degree, "Skill",
                qt => SkillLogic.SkillCache.Value.Where(a => !a.IsGeneral).Select(a => a.ToLite()));

            new Graph<CareerPathEntity>.Execute(CareerPathOperation.RegenerateLevels)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) => 
                {
                    var oldPositions = e.Positions().ToList().GroupToDictionary(a => a.SalaryLevel);

                    var newPositions = Database.Query<SalaryLevelEntity>().ToList()
                    .Select(pattern => new CareerPathLevelEntity
                    {
                        SalaryLevel = pattern,
                        CareerPath = e.ToLite(),
                    }).GroupToDictionary(a => a.SalaryLevel);

                    var newEntities = new List<CareerPathLevelEntity>();
                    Synchronizer.Synchronize(
                          newDictionary: newPositions,
                          oldDictionary: oldPositions,
                          createNew: (k, nGr) =>
                          {
                              newEntities.AddRange(nGr);
                          },
                          removeOld: (k, oGr) =>
                          {

                          },
                          merge: (k, nGr, oGr) =>
                          {

                          });

                    BulkInserter.BulkInsertQueryIds(newEntities, n => n.SalaryLevel);
                
                },
            }.Register();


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
