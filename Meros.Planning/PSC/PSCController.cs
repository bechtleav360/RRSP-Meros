using Meros.Project;
using Meros.Protocol;
using Microsoft.AspNetCore.Mvc;
using Signum.API.Filters;
using Signum.Authorization;
using System.ComponentModel.DataAnnotations;
using System.IO;

namespace Meros.Planning.PSC;

[ValidateModelFilter]
public class PSCController : ControllerBase
{
    [HttpPost("api/psc/importPSCFromExcel/{typeName}")]
    public PSCImportResultModel ImportPSCFromExcel([FromBody, Required] PSCImportModel model, [FromRoute] string typeName)
    {
        var type = TypeLogic.GetType(typeName);

        if (model.File == null)
            return new PSCImportResultModel { ErrorCount = 1, Errors = ["File not found!"]  };

        if (type != typeof(RequirementEntity))
            throw new NotImplementedException();

        return RequirementLogic.ImportFromExcel(model);
    }

 
    [HttpPost("api/psc/exportPSCToExcel/{typeName}")]
    public FileStreamResult ExportPSCToExcel([FromBody, Required] Lite<IDomainEntity> domain, [FromRoute]string typeName)
    {
        var type = TypeLogic.GetType(typeName);

        byte[] binaryFile = PSCLogic.CreateExcel(domain, type);

        var fileName = $"{type.NiceName()} - {domain}.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }
}


