using Meros.Project.Portfolio;
using Signum.API;
using Signum.Authorization;
using Signum.Authorization.Rules;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Meros.PortfolioExt.MyPortfolios;

public static class MyPortfoliosLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;


        ReflectionServer.RegisterLike(typeof(MyPortfoliosMessage), () => TypeAuthLogic.GetAllowed(typeof(PortfolioEntity)).MaxUI() > TypeAllowedBasic.None);
    }
}
