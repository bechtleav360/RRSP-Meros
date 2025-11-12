using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Meros.PlanningProject.BusinessCase;

public class CharterController : ControllerBase
{


    [HttpGet("api/planning/getProjectCharterPropertyRoutes")]
    public List<PropertyRouteEntity> GetProjectCharterPropertyRoutes()
    {
        var list = new List<PropertyRouteEntity>
        {
            PropertyRoute.Construct((CharterEntity pc) => pc.Method).ToPropertyRouteEntity(),
            PropertyRoute.Construct((CharterEntity pc) => pc.Summary).ToPropertyRouteEntity(),
            PropertyRoute.Construct((CharterEntity pc) => pc.ChangeManagement).ToPropertyRouteEntity(),
            PropertyRoute.Construct((CharterEntity pc) => pc.ConfigurationManagement).ToPropertyRouteEntity(),
            PropertyRoute.Construct((CharterEntity pc) => pc.BusinessImplementation).ToPropertyRouteEntity(),
            PropertyRoute.Construct((CharterEntity pc) => pc.RoleDescription).ToPropertyRouteEntity()
        };

        return list;
    }

}
