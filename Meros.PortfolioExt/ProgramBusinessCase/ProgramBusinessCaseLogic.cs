using Meros.Project;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Meros.PortfolioExt.ProgramBusinessCase;
public static class ProgramBusinessCaseLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<ProgramBusinessCaseEntity>()
            .WithSave(ProgramBusinessCaseOperation.Save)
            .WithDelete(ProgramBusinessCaseOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Program,
                e.Situation,
                e.ProgramScope
            });

        DomainRoleLogic.RegisterModuleName(typeof(ProgramBusinessCaseLogic), () => typeof(ProgramBusinessCaseEntity).NiceName());
        DomainRoleLogic.RegisterDomain<ProgramBusinessCaseEntity>(a => a.Program, compile: true);
    }
}
