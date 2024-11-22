using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.Engine.Sync;
using Signum.API;
using Meros.Project;
using Meros.Project.Orders;

namespace Meros.ISO;

public class IsoController : ControllerBase
{
    [HttpPost("api/iso/exportDocumentQMToExcel")]
    public FileStreamResult ExportDocumentQMToExcel([FromBody, Required] Lite<OrderProjectEntity> order)
    {
        byte[] binaryFile = DocumentQMLogic.CreateExcel(order);

        var fileName = $"{order} documents.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }
}
