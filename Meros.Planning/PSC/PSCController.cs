using Meros.Project;
using Meros.Protocol;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using System.ComponentModel.DataAnnotations;
using System.IO;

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

    [HttpGet("api/psc/downloadExcelTemplate")]
    public FileStreamResult DownloadExcelTemplate()
    {
        using (AuthLogic.Disable())
        {
            var file = PSCLogic.ExcelTemplate ?? throw new InvalidOperationException(PSCMessage.ExcelTemplateIsNotDefined.NiceToString());

            return MimeMapping.GetFileStreamResult(new MemoryStream(file.BinaryFile), file.FileName);
        }
    }

    [HttpPost("api/psc/exportPSCToExcel")]
    public FileStreamResult ExportPSCToExcel([FromBody, Required] Lite<ProjectEntity> project)
    {
        byte[] binaryFile = PSCLogic.CreateExcel(project);

        var fileName = $"PSC - {project}.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }
}


