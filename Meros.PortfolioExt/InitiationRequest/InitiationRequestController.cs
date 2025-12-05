using Meros.Project;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PortfolioExt.InitiationRequest;

public class InitiationRequestController : ControllerBase
{
    [HttpGet("api/domain/customProperties/{liteKey}")]
    public List<InitiationRequestPropertyEntity> GetCustomProperties(string liteKey)
    {
        var lite = Lite.Parse<IDomainEntity>(liteKey);

        return Database.Query<InitiationRequestPropertyEntity>().Where(cp => cp.Parent.Is(lite)).ToList();
    }


}
