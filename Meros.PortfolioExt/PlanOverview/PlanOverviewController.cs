using Meros.PlanningProject.PSC;
using Meros.PlanningProject.WorkPackage;
using Meros.PortfolioExt.InitiationRequest;
using Meros.Project;
using Meros.Project.Portfolio;
using Meros.Project.Program;
using Meros.Protocol;
using Meros.StatusReport;
using Microsoft.AspNetCore.Mvc;
using Signum.Utilities.ExpressionTrees;

namespace Meros.PortfolioExt.PlanOverview;

public class PlanOverviewController : ControllerBase
{
    [HttpGet("api/wp/getPlanOverviewInfo/{liteKey}/{progressFromMilestones}")]
    public List<PlanOverviewInfo> GetPlanOverviewInfo(string liteKey, bool progressFromMilestones)
    {
        var lite = (Lite<IDomainEntity>)Lite.Parse(liteKey).InDB(a => a.ToLite()); // to fill model
        if (lite == null)
            return [];

        if (lite is Lite<ProjectEntity> project)
        {
            var prj = project.RetrieveFromCache();
            if (prj.State != DomainState.Active)
                return [];
            var node = new PlanOverviewInfo
            {
                Lite = prj.ToLite(),
                Parent = null,
                StartDate = prj.PlannedStartDate,
                EndDate = prj.PlannedEndDate,
                Progress = progressFromMilestones ? prj.MilestonesProgress() : prj.Progress(),
                Level = PlanLevel.Project,
                ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan,
                Milestones = prj.Milestones().ToList(),
            };
            return [node];
        }
        else if (lite is Lite<ProgramEntity> prg)
        {
            var program = prg.RetrieveFromCache();
            if (program.State != DomainState.Active)
                return [];

            var projects = Database.Query<ProjectEntity>().Where(prj => prj.Parent().Is(prg) && prj.State == DomainState.Active).DisableQueryFilter()
            .Select(prj => new PlanOverviewInfo
            {
                Lite = prj.ToLite(),
                Parent = lite,
                StartDate = prj.PlannedStartDate,
                EndDate = prj.PlannedEndDate,
                Progress = progressFromMilestones ? prj.MilestonesProgress() : prj.Progress(),
                Level = PlanLevel.Project,
                ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan,
                Milestones = prj.Milestones().ToList(),
            }).OrderBy(p => p.StartDate).ToList();
            projects.Add(new PlanOverviewInfo
            {
                Lite = lite,
                Parent = null,
                StartDate = program.PlannedStartDate,
                EndDate = program.PlannedEndDate,
                Progress = progressFromMilestones ? program.AllMilestonesProgress() : program.Progress(),
                Level = PlanLevel.Program,
                ProjectPlan = null,
                Milestones = program.Milestones().ToList(),
            });
            return projects.OrderByDescending(p => p.Level).ThenBy(p => p.Lite.ToString()).ToList();
        }
        else if (lite is Lite<PortfolioEntity> portfolio)
        {
            var portf = portfolio.RetrieveFromCache();
            if (portf.State != DomainState.Active)
                return [];

            var portfolioInfos = Database.Query<PortfolioEntity>().DisableQueryFilter()
                .Where(prtf => (prtf.State == DomainState.Active && prtf.Is(portfolio)) ||
                    (prtf.ParentPortfolio.Is(portfolio) && prtf.ParentPortfolio!.Entity.State == DomainState.Active))
                .Select(prtf => new PlanOverviewInfo
                {
                    Lite = prtf.ToLite(),
                    Parent = prtf.Is(portfolio) ? null : prtf.ParentPortfolio,
                    StartDate = prtf.StartYear.HasValue ? DateOnly.Parse($"{prtf.StartYear}/01/01") : null,
                    EndDate = prtf.EndYear.HasValue ? DateOnly.Parse($"{prtf.EndYear}/12/31") : null,
                    Progress = progressFromMilestones ? prtf.AllMilestonesProgress() : prtf.Progress(),
                    Level = prtf.Type == PortfolioType.OrganizationalPortfolio ? PlanLevel.OrganizationalPortfolio : PlanLevel.Portfolio,
                    Milestones = prtf.Milestones().ToList(),
                }).ToList().OrderBy(p => p.StartDate).ToList();

            var projectInfos = Database.Query<ProjectEntity>().DisableQueryFilter()
                .Where(prj => prj.State == DomainState.Active && prj.Parent().Is(portfolio) ||
                             (prj.Parent()!.Parent().Is(portfolio) && prj.Parent()!.Entity.State == DomainState.Active))
                .Select(prj => new PlanOverviewInfo
                {
                    Lite = prj.ToLite(),
                    Parent = prj.Parent(),
                    StartDate = prj.PlannedStartDate,
                    EndDate = prj.PlannedEndDate,
                    Progress = progressFromMilestones ? prj.MilestonesProgress() : prj.Progress(),
                    Level = PlanLevel.Project,
                    ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan,
                    Milestones = prj.Milestones().ToList(),
                }).OrderBy(p => p.StartDate).ToList();

            var programInfos = Database.Query<ProgramEntity>().DisableQueryFilter()
                .Where(prog => prog.State == DomainState.Active && prog.Portfolio.Is(portfolio))
                .Select(prog => new PlanOverviewInfo
                {
                    Lite = prog.ToLite(),
                    Parent = prog.Portfolio,
                    StartDate = prog.PlannedStartDate,
                    EndDate = prog.PlannedEndDate,
                    Progress = progressFromMilestones ? prog.AllMilestonesProgress() : prog.Progress(),
                    Level = PlanLevel.Program,
                    ProjectPlan = null,
                    Milestones = prog.Milestones().ToList(),
                }).OrderBy(p => p.StartDate).ToList();

            var result = portfolioInfos.Concat(programInfos).Concat(projectInfos).OrderByDescending(p => p.Level).ThenBy(p => p.Lite.ToString()).ToList();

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
}
