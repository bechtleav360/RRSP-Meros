using Meros.PortfolioExt.ProgramBusinessCase;
using Meros.Project;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Meros.PortfolioExt.ProgramCharter;

public static class ProgramCharterLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        sb.Include<ProgramCharterEntity>()
            .WithSave(ProgramCharterOperation.Save)
            .WithDelete(ProgramCharterOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Program
            });

        DomainRoleLogic.RegisterModuleName(typeof(ProgramCharterLogic), () => typeof(ProgramCharterEntity).NiceName());
        DomainRoleLogic.RegisterDomain<ProgramCharterEntity>(a => a.Program, compile: true);
    }
}
