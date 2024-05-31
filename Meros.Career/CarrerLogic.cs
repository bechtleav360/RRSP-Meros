using Signum.Authorization;

namespace Meros.Career;

public static class CarrerLogic
{
    [AutoExpressionField]
    public static IQueryable<UserEntity> AssignedUsers(this RoleDefinitionEntity e) =>
        As.Expression(() => Database.Query<UserEntity>().Where(a => a.Mixin<UserCareerMixin>().RoleAssigmnents.Any(ra => ra.Role.Is(e) && ra.Status == RoleAssignmentStatus.Assigned)));

    [AutoExpressionField]
    public static IQueryable<UserEntity> InterestedUsers(this RoleDefinitionEntity e) =>
    As.Expression(() => Database.Query<UserEntity>().Where(a => a.Mixin<UserCareerMixin>().RoleAssigmnents.Any(ra => ra.Role.Is(e) && ra.Status == RoleAssignmentStatus.Interested)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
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
                      e.Principal,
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
                      e.Description,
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

            sb.Include<PositionEntity>()
                .WithSave(PositionOperation.Save)
                .WithDelete(PositionOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Description,
                    e.CarrerPath,
                    e.SalaryRange,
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
        }
    }
}
