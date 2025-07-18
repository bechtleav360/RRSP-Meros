using Meros.Project;
using Microsoft.AspNetCore.Mvc;
using Microsoft.VisualStudio.TestPlatform.TestHost;
using Signum.API;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Engine.Sync;
using Signum.Entities.Reflection;
using Signum.Files;
using Signum.Word;
using System.ComponentModel.DataAnnotations;
using System.IO;

namespace Meros.ProjectStatusReport;

public class ProMTController : ControllerBase
{
    [HttpGet("api/childProjectStatus")]
    public List<ChildProjectStatusReport> GetPermissionRules([FromQuery]string programId, [FromQuery]string maxDate)
    {
        var date = DateOnly.ParseExact(maxDate, "yyyy-MM-dd");
        var id = PrimaryKey.Parse(programId, typeof(ProjectEntity));
        var result =  Database.Query<ProjectEntity>()
            .Where(a => ((ProjectEntity)a.Parent!.Entity).Id == id)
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
    public ProjectStatusReportEntity? ProjectStatusReport { get; set; }
    public DateOnly? MaxReportDate { get; set; }
    public Lite<ProjectStatusReportEntity>? MaxReport { get; set; }
}
