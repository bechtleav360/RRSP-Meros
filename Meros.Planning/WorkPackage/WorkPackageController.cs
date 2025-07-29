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
        var lite = Lite.Parse(liteKey)
            .InDB(a => a.ToLite()); // to fill model
        if (lite == null)
            return [];

        if (lite is Lite<ProjectEntity> project)
        {
            if (((ProjectLiteModel)project.Model!).Type != ProjectType.Program)
                return [];

            var projects = Database.Query<ProjectEntity>().Where(prj => prj.Is(lite) || prj.Parent.Is(project))
                .Select(prj => new PlanOverviewInfo
                {
                    Lite = prj.ToLite(),
                    Parent = prj.Parent,
                    StartDate = prj.PlannedStartDate,
                    EndDate = prj.PlannedEndDate,
                    Progress = prj.ProjectInitiationRequest()!.Objective()!.Progress ?? 0,
                    Level = prj.Type == ProjectType.Program ? EscalationLevel.Program : EscalationLevel.Project,
                    ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefualtPlan
                }).ToList();
            return projects.OrderByDescending(p => p.Level).ToList();
        }
        else
        {
            var portfolios = Database.Query<PortfolioEntity>().Where(prtf => prtf.Is(lite) || prtf.ParentPortfolio.Is(lite))
                .Select(prtf => new PlanOverviewInfo
                {
                    Lite = prtf.ToLite(),
                    Parent = prtf.Is(lite) ? null : prtf.ParentPortfolio,
                    StartDate = prtf.StartYear.HasValue ? DateOnly.Parse($"{prtf.StartYear}/01/01") : null,
                    EndDate = prtf.EndYear.HasValue ? DateOnly.Parse($"{prtf.EndYear}/12/31") : null,
                    Progress = prtf.Objective()!.Progress ?? 0,
                    Level = prtf.Type == PortfolioType.SuperPortfolio ? EscalationLevel.SuperPortfolio : EscalationLevel.Portfolio
                }).ToList();

            var parents = portfolios.Where(prtf => prtf.Level == EscalationLevel.Portfolio).Select(prtf => prtf.Lite).ToList();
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
                    Level = prj.Type == ProjectType.Program ? EscalationLevel.Program : EscalationLevel.Project,
                    ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefualtPlan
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
    public Lite<ProjectPlanEntity>? ProjectPlan;
}
