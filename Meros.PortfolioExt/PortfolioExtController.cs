using Aspose.Pdf;
using Meros.Planning.PSC;
using Meros.Planning.WorkPackage;
using Meros.Project;
using Microsoft.AspNetCore.Mvc;

namespace Meros.PortfolioExt;

public class PortfolioExtController : ControllerBase
{
    [HttpGet("api/wp/getPlanOverviewInfo/{liteKey}")]
    public List<PlanOverviewInfo> GetPlanOverviewInfo(string liteKey)
    {
        var lite = (Lite<IDomainEntity>)Lite.Parse(liteKey); // to fill model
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
                Progress = prj.Goals().Average(a => (decimal?)a.Progress) ?? 0,
                Level = PlanLevel.Project,
                ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan
            };
            return [node];
        }
        else if (lite is Lite<ProgramEntity> program)
        {
            var projects = Database.Query<ProjectEntity>().Where(prj => prj.Mixin<ProjectPortfolioMixin>().Program.Is(program))
                .Select(prj => new PlanOverviewInfo
                {
                    Lite = prj.ToLite(),
                    Parent = lite,
                    StartDate = prj.PlannedStartDate,
                    EndDate = prj.PlannedEndDate,
                    Progress = prj.Goals().Average(a => (decimal?)a.Progress) ?? 0,
                    Level = PlanLevel.Project,
                    ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan
                }).ToList();

            projects.Add(new PlanOverviewInfo
            {
                Lite = lite,
                Parent = null,
                StartDate = projects.Min(p => p.StartDate),
                EndDate = projects.Max(p => p.EndDate),
                Progress = Database.Query<GoalEntity>().Where(p => p.Domain.Is(program)).Average(a => (decimal?)a.Progress) ?? 0,
                Level = PlanLevel.Program,
                ProjectPlan = null
            });
            return projects.OrderByDescending(p => p.Level).ToList();
        }
        else if (lite is Lite<PortfolioEntity> portfolio)
        {
            var portfolioInfos = Database.Query<PortfolioEntity>()
                .Where(prtf => prtf.Is(portfolio) || prtf.ParentPortfolio.Is(portfolio))
                .Select(prtf => new PlanOverviewInfo
                {
                    Lite = prtf.ToLite(),
                    Parent = prtf.Is(portfolio) ? null : prtf.ParentPortfolio,
                    StartDate = prtf.StartYear.HasValue ? DateOnly.Parse($"{prtf.StartYear}/01/01") : null,
                    EndDate = prtf.EndYear.HasValue ? DateOnly.Parse($"{prtf.EndYear}/12/31") : null,
                    Progress = prtf.Goals().Average(a => (decimal?)a.Progress) ?? 0,
                    Level = prtf.Type == PortfolioType.OrganizationalPortfolio ? PlanLevel.OrganizationalPortfolio : PlanLevel.Portfolio
                }).ToList();

            var portfolios = portfolioInfos.Select(prtf => prtf.Lite).ToList();

            var projectInfos = Database.Query<ProjectEntity>()
                .Where(prj => portfolios.Contains(prj.Mixin<ProjectPortfolioMixin>().Portfolio!) ||
                              portfolios.Contains(prj.Mixin<ProjectPortfolioMixin>().Program!.Entity.Portfolio!))
                .Select(prj => new PlanOverviewInfo
                {
                    Lite = prj.ToLite(),
                    Parent = (Lite<IDomainEntity>?)prj.Mixin<ProjectPortfolioMixin>().Program ?? prj.Mixin<ProjectPortfolioMixin>().Portfolio,
                    StartDate = prj.PlannedStartDate,
                    EndDate = prj.PlannedEndDate,
                    Progress = prj.Goals().Average(a => (decimal?)a.Progress) ?? 0,
                    Level = PlanLevel.Project,
                    ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan
                }).ToList();

            var programInfos = Database.Query<ProgramEntity>()
                .Where(prog => prog.Portfolio != null && portfolios.Contains(prog.Portfolio!))
                .Select(prog => new PlanOverviewInfo
                {
                    Lite = prog.ToLite(),
                    Parent = prog.Portfolio,
                    Progress = prog.Goals().Average(a => (decimal?)a.Progress) ?? 0,
                    Level = PlanLevel.Program,
                    ProjectPlan = null
                }).ToList();

            foreach (var pi in programInfos)
            {
                pi.StartDate = projectInfos.Where(p => p.Parent.Is(pi.Lite)).Min(p => p.StartDate);
                pi.EndDate = projectInfos.Where(p => p.Parent.Is(pi.Lite)).Max(p => p.EndDate);
            }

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
    public Lite<ProjectPlanEntity>? ProjectPlan;
}
