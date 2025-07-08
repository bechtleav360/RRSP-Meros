using Meros.Planning.PSC;
using Meros.Project;
using Meros.Protocol;
using Meros.Tasks;
using Microsoft.AspNetCore.Mvc;
using Signum.API;
using Signum.Authorization;
using System.ComponentModel.DataAnnotations;
using System.IO;

namespace Meros.Planning.WorkPackage;

public class WorkPackageController : ControllerBase
{
    [HttpPost("api/wp/exportWorkPackagesToExcel")]
    public FileStreamResult ExportWorkPackagesToExcel([FromBody, Required] Lite<ProjectPlanEntity> projectPlan)
    {
        byte[] binaryFile = WorkPackageLogicHelpers.CreateExcel(projectPlan);

        var fileName = $"{projectPlan} Arbeitspakete.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }

    [HttpGet("api/wp/getConflicts/{projectId}")]
    public WorkPackageSyncModel GetConflicts(int projectId)
    {
        var project = Lite.Create<ProjectEntity>(projectId);
        return WorkPackageLogicHelpers.GetConflicts(project);
    }

    [HttpGet("api/wp/getCustomFields/{projectId}")]
    public List<JiraField> GetCustomFields(int projectId)
    {
        var project = Lite.Create<ProjectEntity>(projectId);
        var syncConfig = Database.Query<WPSyncConfigurationEntity>().Where(c => c.Project.Is(project)).SingleOrDefault() ?? throw new InvalidOperationException(WorkPackageMessage.WorkPackageSyncConfigurationNotFound.NiceToString());
        var sync = new WorkPackageJIRASynchronizer(project, syncConfig);

        var fields = sync.GetFields().Result;
        return fields.Where(f => f.Custom).ToList();
    }

    [HttpPost("api/wp/importFromExcel")]
    public WorkPackageImportResultModel ImportFromExcel([FromBody, Required] WorkPackageImportModel model)
    {
        if (model.File == null)
            return new WorkPackageImportResultModel { ErrorCount = 1, Errors = ["File not found!"] };

        return WorkPackageLogicHelpers.ImportFromExcel(model);
    }
}


