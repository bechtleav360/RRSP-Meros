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
    public static IQueryable<PositionEntity> Positions(this CareerPathEntity cp) =>
        As.Expression(() => Database.Query<PositionEntity>().Where(a => a.CareerPath.Is(cp)));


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
                      e.User,
                      e.Role,
                      e.Status,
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
                  .WithSave(SalaryRangeOperation.Save)
                  .WithDelete(SalaryRangeOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.MinSalary,
                      e.MaxSalary,
                      e.PositionNamePattern,
                  });

            QueryLogic.Expressions.RegisterWithParameter(
                (SalaryRangeEntity sr, Lite<SkillEntity> sk) => sr.SkillLevels.SingleOrDefaultEx(sl => sl.Skill.Is(sk))!.Level, "Skill",
                qt => SkillLogic.SkillCache.Value.Where(a => a.Group.IsGeneral).Select(a => a.ToLite()));

            sb.Include<CareerPathEntity>()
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

            sb.Include<PositionEntity>()
                .WithUniqueIndex(a => new { a.Name, a.CareerPath })
                .WithExpressionFrom((CareerPathEntity cp) => cp.Positions())
                .WithSave(PositionOperation.Save)
                .WithDelete(PositionOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.CareerPath,
                    e.SalaryRange,
                });

            QueryLogic.Expressions.RegisterWithParameter(
                (PositionEntity sr, Lite<SkillEntity> sk) => sr.SkillLevels.SingleOrDefaultEx(sl => sl.Skill.Is(sk))!.Level, "Skill",
                qt => SkillLogic.SkillCache.Value.Where(a => !a.Group.IsGeneral).Select(a => a.ToLite()));

            new Graph<CareerPathEntity>.Execute(CareerPathOperation.RegeneratePositions)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) => {
                    var name = args.GetArg<string>();

                    var oldPositions = e.Positions().ToList().GroupToDictionary(a => a.SalaryRange);

                    var newPositions = Database.Query<SalaryRangeEntity>().ToList()
                    .SelectMany(sr => sr.PositionNamePattern.SplitNoEmpty(",")
                    .Select(pattern => new PositionEntity
                    {
                        Name = pattern.Trim().Replace("XXX", name),
                        SalaryRange = sr,
                        CareerPath = e.ToLite(),
                    })).GroupToDictionary(a => a.SalaryRange);

                    var newEntities = new List<PositionEntity>();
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
                              StringDistance sd = new StringDistance();

                              var list = (from o in oGr
                                          from n in nGr
                                          select new
                                          {
                                              o,
                                              n,
                                              des = sd.LongestCommonSubsequence(o.Name, n.Name)
                                          }).OrderByDescending(a => a.des)
                                          .ToList();

                              var nGr2 = nGr.ToList();
                              var oGr2 = oGr.ToList();
                              while (list.Count > 0)
                              {
                                  var a = list.First();
                                  a.o.Name = a.n.Name;
                                  if (GraphExplorer.IsGraphModified(a.o))
                                  {
                                      a.o.Execute(PositionOperation.Save);
                                  }
                                  oGr2.Remove(a.o);
                                  nGr2.Remove(a.n);
                                  list.RemoveAll(b => b.o.Is(a.o) || b.n.Is(a.n));
                              }

                              if (nGr2.Any())
                                  newEntities.AddRange(nGr2);
                          });

                    BulkInserter.BulkInsertQueryIds(newEntities, n => n.Name);
                
                },
            }.Register();



            PermissionLogic.RegisterTypes(typeof(UserCareerPermission));
        }
    }
}
