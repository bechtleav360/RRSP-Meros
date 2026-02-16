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
    public FileStreamResult ExportToExcel([FromBody, Required] Lite<StatusReportEntity> statusReport)
    {
        var sr = statusReport.Retrieve();
        byte[] binaryFile = StatusReportExcelLogicHelpers.CreateExcel(sr);
        var fileName = $"{sr.Domain} {typeof(StatusReportEntity).NiceName()} {sr.ReportDate:yyyyMMdd}.xlsx";
        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }

    [HttpPost("api/statusReport/exportToExcelZip")]
    public FileStreamResult ExportToExcelZip([FromBody, Required] List<Lite<StatusReportEntity>> statusReports)
    {
        if (statusReports == null || statusReports.Count == 0)
            throw new ValidationException(ValidationMessage._0IsNotSet.NiceToString(typeof(StatusReportEntity).NicePluralName()));

        var ms = new MemoryStream();
        using (var archive = new ZipArchive(ms, ZipArchiveMode.Create, leaveOpen: true))
        {
            foreach (var srLite in statusReports.Distinct().ToList())
            {
                var sr = srLite.Retrieve();
                byte[] excel = StatusReportExcelLogicHelpers.CreateExcel(sr);

                var entryName = $"{sr.Domain} {typeof(StatusReportEntity).NiceName()} {sr.ReportDate:yyyyMMdd}.xlsx"
                    .Replace("/", "-")
                    .Replace("\\", "-")
                    .Replace(":", "-");

                var entry = archive.CreateEntry(entryName, CompressionLevel.Fastest);
                using (var entryStream = entry.Open())
                {
                    entryStream.Write(excel, 0, excel.Length);
                }
            }
        }

        ms.Position = 0;

        var zipName = $"{typeof(StatusReportEntity).NicePluralName()} {Clock.Now:yyyyMMdd_HHmm}.zip";
        return MimeMapping.GetFileStreamResult(ms, zipName);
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
