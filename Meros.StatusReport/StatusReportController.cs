using Meros.Project;
using Meros.Project.Portfolio;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Graph.Models;
using Signum.Authorization;
using System.ComponentModel.DataAnnotations;
using System.IO;
using System.IO.Compression;

namespace Meros.StatusReport;

public class StatusReportController : ControllerBase
{
    [HttpGet("api/childProjectStatus")]
    public List<ChildProjectStatusReport> GetChildProjectStatus([FromQuery][Required] string parentDomainKey, [FromQuery][Required] string maxDate)
    {
        if (parentDomainKey.IsNullOrEmpty())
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
    public FileStreamResult ExportToExcel([FromBody, Required] List<Lite<StatusReportEntity>> statusReports)
    {
        if (statusReports == null || statusReports.Count == 0)
            throw new ValidationException(ValidationMessage._0IsNotSet.NiceToString(typeof(StatusReportEntity).NicePluralName()));

        var srs = statusReports.Select(lite => lite.Retrieve()).ToList();
        byte[] binaryFile = StatusReportExcelLogicHelpers.CreateExcel(srs);
        var fileName = statusReports.Count == 1 ? $"{srs[0].Domain} {typeof(StatusReportEntity).NiceName()} {srs[0].ReportDate:yyyyMMdd}.xlsx" :
            $"{typeof(StatusReportEntity).NicePluralName()} {Clock.Now:yyyyMMdd_HHmm}.xlsx";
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
