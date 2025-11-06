using Meros.Project;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using System.IO;

namespace Meros.PlanningProject.PSC;

public class PSCController : ControllerBase
{
    [HttpPost("api/psc/importPSCFromExcel")]
    public PSCImportResultModel ImportPSCFromExcel([FromBody, Required] PSCImportModel model)
    {
        if (model.File == null)
            return new PSCImportResultModel { ErrorCount = 1, Errors = ["File not found!"]  };

        return RequirementLogic.ImportFromExcel(model);
    }

    [HttpPost("api/psc/exportPSCToExcel")]
    public FileStreamResult ExportPSCToExcel([FromBody, Required] Lite<ProjectEntity> project)
    {
        byte[] binaryFile = PSCLogic.CreateExcel(project);

        var fileName = $"PSC - {project}.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }
}


