using Meros.PlanningProject.RASCI;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using System.IO;

namespace Meros.Planning;

public class RASCIController : ControllerBase
{
    [HttpPost("api/planning/exportRASCIToExcel")]
    public FileStreamResult ExportRASCIToExcel([FromBody, Required] Lite<RASCIMatrixEntity> rasci)
    {
        var entity = rasci.Retrieve();
        byte[] binaryFile = RasciMatrixLogic.CreateExcel(entity);

        var fileName = $"{entity.Name}.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }
}

