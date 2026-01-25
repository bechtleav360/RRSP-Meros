using Meros.PlanningProject.PSC;
using Meros.PlanningProject.WorkPackage;
using Meros.PortfolioExt.InitiationRequest;
using Meros.Project;
using Meros.Protocol;
using Meros.StatusReport;
using Microsoft.AspNetCore.Mvc;
using Signum.Utilities.ExpressionTrees;

namespace Meros.PortfolioExt.PlanOverview;

public class PlanOverviewController : ControllerBase
{
    [HttpGet("api/wp/getPlanOverviewInfo/{liteKey}")]
    public List<PlanOverviewInfo> GetPlanOverviewInfo(string liteKey)
    {
        var lite = (Lite<IDomainEntity>)Lite.Parse(liteKey).InDB(a => a.ToLite()); // to fill model
        if (lite == null)
            return [];

        if (lite is Lite<ProjectEntity> project)
        {
            var prj = project.RetrieveFromCache();
            var node = new PlanOverviewInfo
            {
                Lite = prj.ToLite(),
                Parent = null,
                StartDate = prj.PlannedStartDate,
                EndDate = prj.PlannedEndDate,
                Progress = prj.Progress(),
                Level = PlanLevel.Project,
                ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan,
                Milestones = prj.Milestones().ToList(),
                UpdatedAt = Database.Query<OperationLogEntity>().Where(ol => ol.Target.Is(project)).Select(ol => ol.Start).OrderByDescending(d => d).First()
            };
            return [node];
        }
        else if (lite is Lite<ProgramEntity> prg)
        {
            var projects = Database.Query<ProjectEntity>().Where(prj => prj.Parent().Is(prg)).DisableQueryFilter()
                .Select(prj => new PlanOverviewInfo
                {
                    Lite = prj.ToLite(),
                    Parent = lite,
                    StartDate = prj.PlannedStartDate,
                    EndDate = prj.PlannedEndDate,
                    Progress = prj.Progress(),
                    Level = PlanLevel.Project,
                    ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan,
                    Milestones = prj.Milestones().ToList(),
                    UpdatedAt = Database.Query<OperationLogEntity>().Where(ol => ol.Target.Is(prj)).Select(ol => ol.Start).OrderByDescending(d => d).First()
                }).OrderBy(p => p.StartDate).ToList();
            var program = prg.RetrieveFromCache();
            projects.Add(new PlanOverviewInfo
            {
                Lite = lite,
                Parent = null,
                StartDate = program.PlannedStartDate,
                EndDate = program.PlannedEndDate,
                Progress = program.Progress(),
                Level = PlanLevel.Program,
                ProjectPlan = null,
                Milestones = program.Milestones().ToList(),
                UpdatedAt = Database.Query<OperationLogEntity>().Where(ol => ol.Target.Is(lite)).Select(ol => ol.Start).OrderByDescending(d => d).First()
            });
            return projects.OrderByDescending(p => p.Level).ToList();
        }
        else if (lite is Lite<PortfolioEntity> portfolio)
        {
            var portfolioInfos = Database.Query<PortfolioEntity>().DisableQueryFilter()
                .Where(prtf => prtf.Is(portfolio) || prtf.ParentPortfolio.Is(portfolio))
                .Select(prtf => new PlanOverviewInfo
                {
                    Lite = prtf.ToLite(),
                    Parent = prtf.Is(portfolio) ? null : prtf.ParentPortfolio,
                    StartDate = prtf.StartYear.HasValue ? DateOnly.Parse($"{prtf.StartYear}/01/01") : null,
                    EndDate = prtf.EndYear.HasValue ? DateOnly.Parse($"{prtf.EndYear}/12/31") : null,
                    Progress = prtf.Progress(),
                    Level = prtf.Type == PortfolioType.OrganizationalPortfolio ? PlanLevel.OrganizationalPortfolio : PlanLevel.Portfolio,
                    Milestones = prtf.Milestones().ToList(),
                    UpdatedAt = Database.Query<OperationLogEntity>().Where(ol => ol.Target.Is(prtf)).Select(ol => ol.Start).OrderByDescending(d => d).First()
                }).ToList().OrderBy(p => p.StartDate).ToList();

            var projectInfos = Database.Query<ProjectEntity>().DisableQueryFilter()
                .Where(prj => prj.Parent().Is(portfolio))
                .Select(prj => new PlanOverviewInfo
                {
                    Lite = prj.ToLite(),
                    Parent = prj.Parent(),
                    StartDate = prj.PlannedStartDate,
                    EndDate = prj.PlannedEndDate,
                    Progress = prj.Progress(),
                    Level = PlanLevel.Project,
                    ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan,
                    Milestones = prj.Milestones().ToList(),
                    UpdatedAt = Database.Query<OperationLogEntity>().Where(ol => ol.Target.Is(prj)).Select(ol => ol.Start).OrderByDescending(d => d).First(),
                }).OrderBy(p => p.StartDate).ToList();

            var programInfos = Database.Query<ProgramEntity>().DisableQueryFilter()
                .Where(prog => prog.Portfolio.Is(portfolio))
                .Select(prog => new PlanOverviewInfo
                {
                    Lite = prog.ToLite(),
                    Parent = prog.Portfolio,
                    StartDate = prog.PlannedStartDate,
                    EndDate = prog.PlannedEndDate,
                    Progress = prog.Progress(),
                    Level = PlanLevel.Program,
                    ProjectPlan = null,
                    Milestones = prog.Milestones().ToList(),
                    UpdatedAt = Database.Query<OperationLogEntity>().Where(ol => ol.Target.Is(prog)).Select(ol => ol.Start).OrderByDescending(d => d).First()
                }).OrderBy(p => p.StartDate).ToList();

            var result = portfolioInfos.Concat(programInfos).Concat(projectInfos).OrderByDescending(p => p.Level).ToList();

            return result;
        }
        else 
            throw new UnexpectedValueException(lite);
    }


   
}

public class PlanOverviewInfo
{
    public Lite<IDomainEntity> Lite;
    public Lite<IDomainEntity>? Parent;
    public DateOnly? StartDate;
    public DateOnly? EndDate;
    public decimal Progress;
    public PlanLevel Level;
    public List<MilestoneEntity> Milestones;
    public Lite<ProjectPlanEntity>? ProjectPlan;
    public DateTime UpdatedAt;
}
