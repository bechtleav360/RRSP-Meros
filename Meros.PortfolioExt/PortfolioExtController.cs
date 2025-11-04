using Aspose.Pdf;
using Meros.Planning.PSC;
using Meros.Planning.WorkPackage;
using Meros.Project;
using Meros.Protocol;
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
                Progress = prj.Progress(),
                Level = PlanLevel.Project,
                ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan,
                Milestones = prj.Milestones().ToList()
            };
            return [node];
        }
        else if (lite is Lite<ProgramEntity> prg)
        {
            var projects = Database.Query<ProjectEntity>().Where(prj => prj.Mixin<ProjectPortfolioMixin>().ParentDomain.Is(prg))
                .Select(prj => new PlanOverviewInfo
                {
                    Lite = prj.ToLite(),
                    Parent = lite,
                    StartDate = prj.PlannedStartDate,
                    EndDate = prj.PlannedEndDate,
                    Progress = prj.Progress(),
                    Level = PlanLevel.Project,
                    ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan,
                    Milestones = prj.Milestones().ToList()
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
                Milestones = program.Milestones().ToList()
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
                    Progress = prtf.Progress(),
                    Level = prtf.Type == PortfolioType.OrganizationalPortfolio ? PlanLevel.OrganizationalPortfolio : PlanLevel.Portfolio,
                    Milestones = prtf.Milestones().ToList()
                }).ToList().OrderBy(p => p.StartDate).ToList();

            var projectInfos = Database.Query<ProjectEntity>()
                .Where(prj => prj.Mixin<ProjectPortfolioMixin>().ParentDomain!.Is(portfolio))
                .Select(prj => new PlanOverviewInfo
                {
                    Lite = prj.ToLite(),
                    Parent = prj.Mixin<ProjectPortfolioMixin>().ParentDomain,
                    StartDate = prj.PlannedStartDate,
                    EndDate = prj.PlannedEndDate,
                    Progress = prj.Progress(),
                    Level = PlanLevel.Project,
                    ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan,
                    Milestones = prj.Milestones().ToList()
                }).OrderBy(p => p.StartDate).ToList();

            var programInfos = Database.Query<ProgramEntity>()
                .Where(prog => prog.Portfolio != null && prog.Portfolio!.Is(portfolio))
                .Select(prog => new PlanOverviewInfo
                {
                    Lite = prog.ToLite(),
                    Parent = prog.Portfolio,
                    StartDate = prog.PlannedStartDate,
                    EndDate = prog.PlannedEndDate,
                    Progress = prog.Progress(),
                    Level = PlanLevel.Program,
                    ProjectPlan = null,
                    Milestones = prog.Milestones().ToList()
                }).OrderBy(p => p.StartDate).ToList();

            var result = portfolioInfos.Concat(programInfos).Concat(projectInfos).OrderByDescending(p => p.Level).ToList();

            return result;
        }
        else 
            throw new UnexpectedValueException(lite);
    }

    [HttpGet("api/domain/customProperties/{liteKey}")]
    public List<InitiationRequestPropertyEntity> GetCustomProperties(string liteKey)
    {
        var lite = Lite.Parse<IDomainEntity>(liteKey);

        if (lite is Lite<ProgramEntity> prog)
            return Database.MListQuery((ProgramEntity p) => p.Mixin<DomainInitMixin>().InitiationRequestProperties).Where(a => a.Parent.Is(prog)).OrderBy(a => a.RowOrder).Select(a => a.Element).ToList();

        if (lite is Lite<PortfolioEntity> port)
            return Database.MListQuery((PortfolioEntity p) => p.Mixin<DomainInitMixin>().InitiationRequestProperties).Where(a => a.Parent.Is(port)).OrderBy(a => a.RowOrder).Select(a => a.Element).ToList();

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
