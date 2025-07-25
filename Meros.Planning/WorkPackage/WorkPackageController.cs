using Meros.Planning.PSC;
using Meros.Portfolio;
using Meros.Project;
using Meros.Protocol;
using Meros.Risk;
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

    [HttpGet("api/wp/getPlanOverviewInfo/{liteKey}")]
    public List<PlanOverviewInfo> GetPlanOverviewInfo(string liteKey)
    {
        var lite = Lite.Parse(liteKey);
        if (lite == null)
            return [];

        if (lite is Lite<ProjectEntity> proj)
        {
            if (((ProjectLiteModel)proj.Model!).Type != ProjectType.Program)
                return [];

            var projects = Database.Query<ProjectEntity>().Where(p => p.Parent.Is(proj))
                .Select(p => new PlanOverviewInfo
                {
                    Lite = p.ToLite(),
                    Parent = p.Parent,
                    StartDate = p.PlannedStartDate,
                    EndDate = p.PlannedEndDate,
                    Progress = p.ProjectInitiationRequest()!.Objective()!.Progress ?? 0,
                    Level = EscalationLevel.Program
                }).ToList();
            return projects.OrderByDescending(p => p.Level).ToList();
        }
        else
        {
            var portfolios = Database.Query<PortfolioEntity>().Where(p => (p.Is(lite) || p.ParentPortfolio.Is(lite)))
                .Select(p => new PlanOverviewInfo
                {
                    Lite = p.ToLite(),
                    Parent = p.ParentPortfolio,
                    StartDate = p.StartYear.HasValue ? DateOnly.Parse($"{p.StartYear}/01/01") : null,
                    EndDate = p.EndYear.HasValue ? DateOnly.Parse($"{p.EndYear}/12/31") : null,
                    Progress = p.Objective()!.Progress ?? 0,
                    Level = p.Type == PortfolioType.SuperPortfolio ? EscalationLevel.SuperPortfolio : EscalationLevel.Portfolio
                }).ToList();
            var parents = portfolios.Where(p => p.Level == EscalationLevel.Portfolio).Select(p => p.Lite).ToList();
            var projects = Database.Query<ProjectEntity>().Where(prj => 
                (prj.Parent == null && prj.ProjectInitiationRequest() != null && prj.ProjectInitiationRequest()!.Portfolio != null && parents.Contains(prj.ProjectInitiationRequest()!.Portfolio!)) ||
                (prj.Parent != null && prj.Parent!.Entity.ProjectInitiationRequest() != null && prj.Parent!.Entity.ProjectInitiationRequest()!.Portfolio != null && parents.Contains(prj.Parent.Entity.ProjectInitiationRequest()!.Portfolio!)))
                .Select(prj => new PlanOverviewInfo
                {
                    Lite = prj.ToLite(),
                    Parent = prj.Parent != null ? prj.Parent : prj.ProjectInitiationRequest()!.Portfolio!,
                    StartDate = prj.PlannedStartDate,
                    EndDate = prj.PlannedEndDate,
                    Progress = prj.ProjectInitiationRequest()!.Objective()!.Progress ?? 0,
                    Level = prj.Type == ProjectType.Program ? EscalationLevel.Program : EscalationLevel.Project
                }).ToList();

            portfolios.AddRange(projects);
            return portfolios.OrderByDescending(p => p.Level).ToList();
        }
    }
}

public class PlanOverviewInfo
{
    public Lite<Entity> Lite;
    public Lite<Entity>? Parent;
    public DateOnly? StartDate;
    public DateOnly? EndDate;
    public decimal Progress;
    public EscalationLevel Level;
}
