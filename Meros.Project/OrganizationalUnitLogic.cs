using Signum.Authorization;
using Signum.Security;

namespace Meros.Project;

public static class OrganizationalUnitLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<OrganizationalUnitEntity>()
              .WithSave(OrganizationalUnitOperation.Save)
              .WithDelete(OrganizationalUnitOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Name
              });

        sb.Include<PracticeEntity>()
            .WithSave(PracticeOperation.Save)
            .WithDelete(PracticeOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.LongName,
                e.OrganizationalUnit
            });

        UserWithClaims.FillClaims += (userWithClaims, user) =>
        {
            using (AuthLogic.Disable())
            {
                var practice = ((UserEntity)user).Mixin<UserProjectMixin>().Practice;
                if(practice != null)
                    userWithClaims.Claims["Practice"] = (int)practice.Id;
            }
        };
    }
}
