using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

namespace Meros.Planning.PSC;

public class PSCController : ControllerBase
{
    [HttpPost("api/psc/importPSCFromExcel")]
    public PSCImportResultModel ImportPSCFromExcel([FromBody, Required] PSCImportModel model)
    {
        if (model.File == null)
            return new PSCImportResultModel { ErrorCount = 1, Errors = ["File not found!"]  };

        return RequirementLogic.ImportFromExcel(model);
    }

}


