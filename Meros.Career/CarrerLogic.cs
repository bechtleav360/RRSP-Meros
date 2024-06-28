using Signum.Authorization;
using Signum.Engine.Sync;

namespace Meros.Career;

public static class CarrerLogic
{
    [AutoExpressionField]
    public static IQueryable<UserEntity> AssignedUsers(this RoleDefinitionEntity e) =>
        As.Expression(() => Database.Query<RoleAssignmentEntity>().Where(ura => ura.Role.Is(e) && ura.Status == RoleAssignmentStatus.Assigned).Select(a => a.User.Entity));

    [AutoExpressionField]
    public static IQueryable<UserEntity> InterestedUsers(this RoleDefinitionEntity e) =>
         As.Expression(() => Database.Query<RoleAssignmentEntity>().Where(ura => ura.Role.Is(e) && ura.Status == RoleAssignmentStatus.Interested).Select(a => a.User.Entity));


    [AutoExpressionField]
    public static IQueryable<PositionEntity> Positions(this CarrerPathEntity cp) =>
        As.Expression(() => Database.Query<PositionEntity>().Where(a => a.CarrerPath.Is(cp)));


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
                      e.Level,
                      e.MinSalary,
                      e.MaxSalary,
                  });



            sb.Include<CarrerPathEntity>()
                  .WithSave(CarrerPathOperation.Save)
                  .WithDelete(CarrerPathOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.OrganizationalUnit,
                      e.RelatedToPractice,
                  });

            sb.Include<PositionEntity>()
                .WithExpressionFrom((CarrerPathEntity cp) => cp.Positions())
                .WithSave(PositionOperation.Save)
                .WithDelete(PositionOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.CarrerPath,
                    e.SalaryRange,
                });


            new Graph<CarrerPathEntity>.Execute(CarrerPathOperation.RegeneratePositions)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) => {
                    var name = args.GetArg<string>();

                    var oldPositions = e.Positions().ToList().GroupBy(a => a.SalaryRange).ToDictionaryEx(a => a.Key, a => a.FirstEx());

                    var newPositions = Database.Query<SalaryRangeEntity>().ToList().Select(sr => new PositionEntity
                    {
                        Name = sr.PositionNamePattern.Replace("XXX", name),
                        SalaryRange = sr,
                        CarrerPath = e.ToLite(),
                    }).ToDictionary(a => a.SalaryRange);

                    var newEntities = new List<PositionEntity>();
                    Synchronizer.Synchronize(
                          newDictionary: newPositions,
                          oldDictionary: oldPositions,
                          createNew: (k, n) =>
                          {
                              newEntities.Add(n);
                          },
                          removeOld: (k, o) =>
                          {
                          },
                          merge: (k, n, o) =>
                          {
                              o.Name = n.Name;

                              if (GraphExplorer.IsGraphModified(o))
                              {
                                  o.Execute(PositionOperation.Save);
                              }
                          });

                    BulkInserter.BulkInsertQueryIds(newEntities, n => n.SalaryRange);
                
                },
            }.Register();



            PermissionLogic.RegisterTypes(typeof(UserCareerPermission));
        }
    }
}
