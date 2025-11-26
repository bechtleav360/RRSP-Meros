using Meros.Project;
using Signum.API;
using Signum.Authorization;
using Signum.Authorization.Rules;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Meros.PlanningProject.MyProjects;

public static class MyProjectsLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;


        ReflectionServer.RegisterLike(typeof(MyProjectsMessage), () => TypeAuthLogic.GetAllowed(typeof(ProjectEntity)).MaxUI() > TypeAllowedBasic.None);
    }
}
