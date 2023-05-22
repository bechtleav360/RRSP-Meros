using Agile360.ProMT;
using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.Engine.Sync;
using Signum.API;
using Meros.Project;

namespace Agile360.App.Development;

public class ProMTController : ControllerBase
{
    [HttpPost("api/promt/exportDocumentQMToExcel")]
    public FileStreamResult ExportDocumentQMToExcel([FromBody, Required] Lite<ProjectEntity> project)
    {
        byte[] binaryFile = DocumentQMLogic.CreateExcel(project);

        var fileName = $"{project} documents.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }
}
