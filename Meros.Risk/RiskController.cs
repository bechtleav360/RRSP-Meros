using Agile360.ProMT;
using Agile360.Working;
using Signum.Authorization;
using Signum.Word;
using Signum.Files;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.Engine.Sync;
using Signum.Entities.Reflection;
using Signum.API;

namespace Agile360.App.Development;

public class ProMTController : ControllerBase
{

    [HttpGet("api/promt/getRiskTemplate/{onlyPercent}")]
    public Lite<WordTemplateEntity>? GetRiskTemplate(bool onlyPercent)
    {
        return onlyPercent ? Starter.Configuration.Value.RiskManagementPercentReportTemplate : Starter.Configuration.Value.RiskManagementReportTemplate;
    }
}
