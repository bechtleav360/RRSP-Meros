using Meros.Project;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Graph.Models;
using Signum.Authorization;
using System.ComponentModel.DataAnnotations;
using System.IO;

namespace Meros.StatusReport;

public class StatusReportController : ControllerBase
{
    [HttpGet("api/childProjectStatus")]
    public List<ChildProjectStatusReport> GetChildProjectStatus([FromQuery][Required] string parentDomainKey, [FromQuery][Required] string maxDate)
    {
        if(parentDomainKey.IsNullOrEmpty())
            throw new ArgumentNullException(nameof(parentDomainKey));

        //using (AuthLogic.Disable())
        {
            var parentDomain = Lite.Parse<IDomainEntity>(parentDomainKey);
            var date = DateOnly.ParseExact(maxDate, "yyyy-MM-dd");
            var result = Administrator.QueryDisableAssertAllowed<DomainParentEntity>()
                .Where(a => a.Parent.Is(parentDomain))
                .Select(a => new ChildProjectStatusReport
                {
                    Domain = a.Child,
                    StatusReport = a.Child.Entity.StatusReports().Where(a => a.ReportDate <= date).OrderByDescending(a => a.ReportDate).FirstOrDefault(),
                    MaxReportDate = (DateOnly?)a.Child.Entity.StatusReports().OrderByDescending(a => a.ReportDate).FirstOrDefault()!.ReportDate,
                    MaxReport = a.Child.Entity.StatusReports().OrderByDescending(a => a.ReportDate).FirstOrDefault()!.ToLite(),
                    IsReportingChild = false,
                })
                .ToList();

            if (Schema.Current.Tables.ContainsKey(typeof(DomainReportingParentEntity)))
            {
                var reportingChilds = Database.Query<DomainReportingParentEntity>()
                   .Where(a => a.Parent.Is(parentDomain))
                   .Select(a => new ChildProjectStatusReport
                   {
                       Domain = a.Child,
                       StatusReport = a.Child.Entity.StatusReports().Where(a => a.ReportDate <= date).OrderByDescending(a => a.ReportDate).FirstOrDefault(),
                       MaxReportDate = (DateOnly?)a.Child.Entity.StatusReports().OrderByDescending(a => a.ReportDate).FirstOrDefault()!.ReportDate,
                       MaxReport = a.Child.Entity.StatusReports().OrderByDescending(a => a.ReportDate).FirstOrDefault()!.ToLite(),
                       IsReportingChild = true
                   })
                   .ToList();

                result.AddRange(reportingChilds);
            }

            return result;
        }
    }

    [HttpPost("api/statusReport/exportToExcel")]
    public FileStreamResult ExportToExcel([FromBody, Required] Lite<StatusReportEntity> statusReport)
    {
        byte[] binaryFile = StatusReportExcelLogicHelpers.CreateExcel(statusReport);

        var sr = statusReport.Retrieve();
        var fileName = $"{sr.Domain} {typeof(StatusReportEntity).NiceName()} {sr.ReportDate:yyyyMMdd}.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }
}

public class ChildProjectStatusReport
{
    public Lite<IDomainEntity> Domain { get; set; }
    public StatusReportEntity? StatusReport { get; set; }
    public DateOnly? MaxReportDate { get; set; }
    public Lite<StatusReportEntity>? MaxReport { get; set; }
    public bool IsReportingChild { get; set; }
}
