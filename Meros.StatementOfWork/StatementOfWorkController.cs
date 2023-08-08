using Meros.Project;
using Microsoft.AspNetCore.Mvc;
using Signum.API.Filters;
using Signum.Authorization;
using Signum.Files;
using System.ComponentModel.DataAnnotations;
using System.IO;

namespace Meros.StatementOfWork;

public class StatementOfWorkController : ControllerBase
{
    [HttpPost("api/meros/getPropertyRoute")]
    public PropertyRouteEntity? GetPropertyRoute([FromBody, Required] PropertyRoute propertyRoute)
    {
        return PropertyRouteLogic.ToPropertyRouteEntity(propertyRoute);
    }
}
