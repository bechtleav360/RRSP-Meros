using Meros.Project;
using Microsoft.AspNetCore.Mvc;

namespace Meros.StatusReport;

public class StatusReportController : ControllerBase
{
    [HttpGet("api/childProjectStatus")]
    public List<ChildProjectStatusReport> GetPermissionRules([FromQuery] string programId, [FromQuery] string maxDate)
    {
        var date = DateOnly.ParseExact(maxDate, "yyyy-MM-dd");
        var id = PrimaryKey.Parse(programId, typeof(ProgramEntity));
        var result = Database.Query<ProjectEntity>()
            .Where(a => a.Mixin<ProjectPortfolioMixin>().ParentDomain!.Id.Equals(id))
            .Select(a => new ChildProjectStatusReport
            {
                Project = a.ToLite(),
                ProjectStatusReport = a.StatusReports().Where(a => a.ReportDate <= date).OrderByDescending(a => a.ReportDate).FirstOrDefault(),
                MaxReportDate = (DateOnly?)a.StatusReports().OrderByDescending(a => a.ReportDate).FirstOrDefault()!.ReportDate,
                MaxReport = a.StatusReports().OrderByDescending(a => a.ReportDate).FirstOrDefault()!.ToLite()
            })
            .ToList();

        return result;
    }
}

public class ChildProjectStatusReport
{
    public Lite<ProjectEntity> Project { get; set; }
    public StatusReportEntity? ProjectStatusReport { get; set; }
    public DateOnly? MaxReportDate { get; set; }
    public Lite<StatusReportEntity>? MaxReport { get; set; }
}
