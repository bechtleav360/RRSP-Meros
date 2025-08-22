using Meros.Career.Agreement;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Signum.Authorization;
using Signum.Mailing;
using System.ComponentModel.DataAnnotations;
using System.DirectoryServices.AccountManagement;
using System.IO;
using System.IO.Compression;
using System.Net.Mail;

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
                        "<p><a href='"+urlLeft+"'>"+ urlLeft +"</a></p>"
                }
            };
            EmailLogic.SendMail(mail);
        }
    }

    [HttpPost("api/Agreement/export")]
    public FileStreamResult ExportMarkdownZip([Required, FromBody] AgreementDownloadModel adm)
    {
        var files = new List<(string FileName, MemoryStream Stream)>();
        if (adm.DownloadAll)
        {
            Database.RetrieveAll<AgreementEntity>().Where(ae => ae.Document != null).ToList().ForEach(ae =>
            {
                try
                {
                    var doc = ae.Document;
                    var principal = ae.User.Retrieve().Mixin<UserCareerMixin>().Practice!.Retrieve().PrincipalForNotifications;
                    var notifyPrincipal = (principal == null) ? "PrincipalNotSet" : principal.ToString();
                    var ms = new MemoryStream(doc!.BinaryFile);
                    ms.Seek(0, SeekOrigin.Begin);
                    files.Add(($"{ae.User.ToString()}_{ae.AgreedOn}_{notifyPrincipal}_AgreementExport.pdf", ms));
                }
                catch (Exception ex)
                {
                    throw new ApplicationException($"Problem with Exporting Documents with User {ae.User.ToString()}", ex);
                }
            });
        }
        else
        {
            Database.RetrieveAll<AgreementEntity>().Where(ae => ae.Document != null).ToList().ForEach(ae =>
            {
                var practice = ae.User.Retrieve().Mixin<UserCareerMixin>().Practice;
                if(practice != null && practice.Is(adm.Practice))
                {
                    try
                    {
                        var doc = ae.Document;
                        var ms = new MemoryStream(doc!.BinaryFile);
                        ms.Seek(0, SeekOrigin.Begin);
                        files.Add(($"{ae.User.ToString()}_{ae.AgreedOn}_AgreementExport.pdf", ms));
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
