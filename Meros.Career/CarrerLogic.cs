namespace Meros.Career;

public static class CarrerLogic
{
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
                      e.Name,
                      e.Principal
                  });

            sb.Include<PracticeEntity>()
                  .WithSave(PracticeOperation.Save)
                  .WithDelete(PracticeOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.OrganizationalUnit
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
                      e.Name,
                      e.Level,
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
                    e.Practice,
                    e.SalaryRange,
                });
        }
    }
}
