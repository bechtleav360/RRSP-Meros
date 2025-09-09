using Meros.Planning.PSC;
using Meros.Planning.WorkPackage;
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

namespace Meros.Portfolio;

public class PortfolioController : ControllerBase
{
    [HttpGet("api/wp/getPlanOverviewInfo/{liteKey}")]
    public List<PlanOverviewInfo> GetPlanOverviewInfo(string liteKey)
    {
        var lite = Lite.Parse(liteKey)
            .InDB(a => a.ToLite()); // to fill model
        if (lite == null)
            return [];

        if (lite is Lite<ProgramEntity> program)
        {
            var projects = Database.Query<ProjectEntity>().Where(prj => prj.Mixin<ProjectProgramMixin>().Program.Is(program))
                .Select(prj => new PlanOverviewInfo
                {
                    Lite = prj.ToLite(),
                    Parent = lite,
                    StartDate = prj.PlannedStartDate,
                    EndDate = prj.PlannedEndDate,
                    Progress = prj.InitiationRequest()!.Objective()!.Progress ?? 0,
                    Level = PlanLevel.Project,
                    ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan
                }).ToList();
            projects.Add(new PlanOverviewInfo {
                Lite = lite,
                Parent = null,
                StartDate = projects.Min(p => p.StartDate),
                EndDate = projects.Max(p => p.EndDate),
                Progress = program.InDB(p => p.InitiationRequest()!.Objective()!.Progress) ?? 0,
                Level = PlanLevel.Program,
                ProjectPlan = null
            });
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
                    Level = prtf.Type == PortfolioType.SuperPortfolio ? PlanLevel.SuperPortfolio : PlanLevel.Portfolio
                }).ToList();

            var parents = portfolios.Where(prtf => prtf.Level == PlanLevel.Portfolio).Select(prtf => prtf.Lite).ToList();
            var projects = Database.Query<ProjectEntity>().Where(prj => prj.Mixin<ProjectPortfolioMixin>().Portfolio!= null && parents.Contains(prj.Mixin<ProjectPortfolioMixin>().Portfolio!) ||
                prj.Mixin<ProjectProgramMixin>().Program != null &&  parents.Contains(prj.Mixin<ProjectProgramMixin>().Program!.Entity.Portfolio!))
                .Select(prj => new PlanOverviewInfo
                {
                    Lite = prj.ToLite(),
                    Parent = prj.Mixin<ProjectProgramMixin>().Program != null ? prj.Mixin<ProjectProgramMixin>().Program : prj.Mixin<ProjectPortfolioMixin>().Portfolio!,
                    StartDate = prj.PlannedStartDate,
                    EndDate = prj.PlannedEndDate,
                    Progress = prj.InitiationRequest()!.Objective()!.Progress ?? 0,
                    Level = PlanLevel.Project,
                    ProjectPlan = prj.Mixin<ProjectPlanMixin>().DefaultPlan
                }).ToList();

            var programs = Database.Query<ProgramEntity>().Where(prog => prog.Portfolio != null && parents.Contains(prog.Portfolio!))
                .Select(prog => new PlanOverviewInfo
                {
                    Lite = prog.ToLite(),
                    Parent = prog.Portfolio,
                    StartDate = projects.Where(p => p.Parent.Is(prog)).Min(p => p.StartDate),
                    EndDate = projects.Where(p => p.Parent.Is(prog)).Max(p => p.EndDate),
                    Progress = prog.InitiationRequest()!.Objective()!.Progress ?? 0,
                    Level = PlanLevel.Program,
                    ProjectPlan = null
                }).ToList();

            portfolios.AddRange(programs);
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
    public PlanLevel Level;
    public Lite<ProjectPlanEntity>? ProjectPlan;
}
