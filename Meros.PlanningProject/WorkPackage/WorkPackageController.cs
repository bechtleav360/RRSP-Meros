using Meros.Project;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using System.IO;

namespace Meros.PlanningProject.WorkPackage;

public class WorkPackageController : ControllerBase
{
    [HttpPost("api/wp/exportWorkPackagesToExcel")]
    public FileStreamResult ExportWorkPackagesToExcel([FromBody, Required] Lite<ProjectPlanEntity> projectPlan)
    {
        byte[] binaryFile = WorkPackageLogicHelpers.CreateExcel(projectPlan);

        var fileName = $"{projectPlan} Arbeitspakete.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }

    [HttpPost("api/wp/importFromExcel")]
    public WorkPackageImportResultModel ImportFromExcel([FromBody, Required] WorkPackageImportModel model)
    {
        if (model.File == null)
            return new WorkPackageImportResultModel { ErrorCount = 1, Errors = ["File not found!"] };

        return WorkPackageLogicHelpers.ImportFromExcel(model);
    }
}

