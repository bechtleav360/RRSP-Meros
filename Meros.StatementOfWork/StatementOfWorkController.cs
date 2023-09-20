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
    static object lockKey = new object();

    [HttpGet("api/sow/propertyRoute")]
    public PropertyRouteEntity? GetPropertyRoute(string typeName, string propertyPath)
    {
        var pr = PropertyRoute.Parse(TypeLogic.GetType(typeName), propertyPath);

        lock (lockKey)
        {
            var prEntity = pr.ToPropertyRouteEntity();

            if (prEntity.IsNew)
                prEntity.Save();

            return prEntity;
        }
    }
}
