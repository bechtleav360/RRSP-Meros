namespace Meros.Career;

public static class CarreerLogic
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
                      e.AssignmentDuiration,
                  });

            sb.Include<SkillsetEntity>()
                  .WithSave(SkillsetOperation.Save)
                  .WithDelete(SkillsetOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Level,
                      e.OrganizationalUnit
                  });
        }
    }
}
