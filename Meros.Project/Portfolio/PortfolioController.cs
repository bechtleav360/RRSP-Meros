using Meros.Project.Program;
using Microsoft.AspNetCore.Mvc;
using Signum.Dashboard;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.Project.Portfolio;
public class PortfolioController : ControllerBase
{
    [HttpGet("api/getDomainDashboard/{liteKey}")]
    public Lite<DashboardEntity> GetDomainDashboard(string liteKey)
    {
        var domain = ((Lite<IDomainEntity>)Lite.Parse(liteKey)).RetrieveFromCache();

        return domain.DefaultDashboard ?? (domain is ProjectEntity ? ProjectLogic.ConfiguredDefaultDashboard :
            domain is ProgramEntity ? ProgramLogic.ConfiguredDefaultDashboard : PortfolioLogic.ConfiguredDefaultDashboard) ?? throw new InvalidOperationException("default dashboard is not configured");
    }
}
