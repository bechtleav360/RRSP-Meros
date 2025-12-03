using Meros.Project;
using Signum.API;
using Signum.Authorization;
using Signum.Authorization.Rules;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Meros.PlanningProject.MyPrograms;

public static class MyProgramsLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;


        ReflectionServer.RegisterLike(typeof(MyProgramsMessage), () => TypeAuthLogic.GetAllowed(typeof(ProgramEntity)).MaxUI() > TypeAllowedBasic.None);
    }
}
