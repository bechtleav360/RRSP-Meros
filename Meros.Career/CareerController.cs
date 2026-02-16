using Meros.Career.Agreement;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using Signum.Files;
using Signum.Mailing;
using System.ComponentModel.DataAnnotations;
using System.IO;
using System.IO.Compression;

namespace Meros.Career;

public class CareerController : ControllerBase
{
    [HttpPost("api/career/rejectionEmail/{agreementId}")]
    public void ChangeEncryptedApplicationName(int agreementId, [FromBody] string message)
    {
        var urlLeft = EmailLogic.Configuration.UrlLeft;
        var agreement = Database.Retrieve<AgreementEntity>(agreementId);
        var user = agreement.User.Retrieve();
        using (AuthLogic.Disable())
        {
            var from = Database.Retrieve<EmailSenderConfigurationEntity>(1).DefaultFrom;
            var mail = new EmailMessageEntity
            {
                Recipients = { new EmailRecipientEmbedded { Kind = EmailRecipientKind.To, EmailAddress = user.Mixin<UserCareerMixin>().Practice!.Retrieve().PrincipalForNotifications!.Retrieve().Email! } },
                Subject = AgreementMessage.AgreementRejection.NiceToString(),
                IsBodyHtml = true,
                From = from!,
                Body = new BigStringEmbedded
                {
                    Text = AgreementMessage.User0RejectedTheAgreementMadePreviousWithTheFollowingComment1.NiceToString(user.ToString(), message) +
                        "<p><a href='" + urlLeft + "'>" + urlLeft + "</a></p>"
                }
            };
            EmailLogic.SendMail(mail);
        }
    }

    [HttpPost("api/Agreement/export")]
    public FileStreamResult ExportMarkdownZip([Required, FromBody] AgreementDownloadModel adm)
    {
        var files = new List<(string FileName, MemoryStream Stream)>();
        var agreements = Database.RetrieveAll<AgreementEntity>().Where(ae => ae.Document != null).ToList();
        if (adm.DownloadAll)
        {
            agreements.ForEach(ae =>
            {
                try
                {
                    var doc = ae.Document;
                    //principals do not have practices
                    var practice = ae.User.Retrieve().Mixin<UserCareerMixin>().Practice;
                    var principal = practice != null ? practice.Retrieve().PrincipalForNotifications : null;
                    var notifyPrincipal = principal == null ? "PrincipalNotSet" : principal.ToString();
                    var ms = new MemoryStream();
                    using (var bytes = doc!.OpenRead())
                    {
                        bytes.CopyTo(ms);
                    }
                    ms.Seek(0, SeekOrigin.Begin);
                    files.Add(($"{ae.User.ToString()}-{ae.AgreedOn.ToString("yyyy-MM-dd")}-{notifyPrincipal}-AgreementExport.md", ms));
                }
                catch (Exception ex)
                {
                    ex.Data["Aggreement"] = ae;
                    throw new ApplicationException($"Problem with Exporting Documents with User {ae.User.ToString()}");
                }
            });
        }
        else
        {
            if (adm.Practice == null)
                throw new ApplicationException(ValidationMessage._0IsNotSet.NiceToString("Practice"));
            agreements.ForEach(ae =>
            {
                var practice = ae.User.Retrieve().Mixin<UserCareerMixin>().Practice;
                if (practice != null && practice.Is(adm.Practice))
                {
                    try
                    {
                        var doc = ae.Document;
                        var ms = new MemoryStream();
                        using (var bytes = doc!.OpenRead())
                        {
                            bytes.CopyTo(ms);
                        }
                        ms.Seek(0, SeekOrigin.Begin);
                        files.Add(($"{ae.User.ToString()}-{ae.AgreedOn.ToString("yyyy-MM-dd")}-AgreementExport.md", ms));
                    }
                    catch (Exception ex)
                    {
                        throw new ApplicationException($"Problem with Exporting Documents with User {ae.User.ToString()}", ex);
                    }
                }
            });
        }

        var zipStream = CreateZipFromStreams(files);
        return File(zipStream, "application/zip", "Agreement_Export.zip");
    }

    private static MemoryStream CreateZipFromStreams(List<(string FileName, MemoryStream Stream)> files)
    {
        var zipStream = new MemoryStream();

        using (var archive = new ZipArchive(zipStream, ZipArchiveMode.Create, leaveOpen: true))
        {
            foreach (var (fileName, stream) in files)
            {
                var entry = archive.CreateEntry(fileName, CompressionLevel.Optimal);

                using (var entryStream = entry.Open())
                {
                    stream.Position = 0;
                    stream.CopyTo(entryStream);
                }
            }
        }

        zipStream.Position = 0;
        return zipStream;
    }
}

public class DeleteRejectedSkillsResponse
{
    public int DeletedCount { get; set; }
}

public class RejectSelectedSkillsResponse
{
    public int RejectedCount { get; set; }
    public List<UnchangedSkillInfo> UnchangedSkills { get; set; } = new List<UnchangedSkillInfo>();
}

public class UnchangedSkillInfo
{
    public string Name { get; set; } = "";
    public string CurrentState { get; set; } = "";
}
