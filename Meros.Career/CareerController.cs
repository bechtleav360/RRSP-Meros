using Meros.Career.Agreement;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using Signum.Files;
using Signum.Mailing;
using System.ComponentModel.DataAnnotations;
using System.IO;
using System.IO.Compression;
using Signum.Word;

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
    public FileStreamResult ExportAgreementPDFZip([Required, FromBody] AgreementDownloadModel adm)
    {
        var files = new List<(string FileName, FilePathEmbedded)>();
        var agreements = Database.RetrieveAll<AgreementEntity>().Where(ae => ae.State == AgreementState.Active || ae.State == AgreementState.Closed)
            .Where(a => adm.DownloadAll || a.User.Entity.Mixin<UserCareerMixin>().Practice.Is(adm.Practice))
            .Select(a => new { a.PDFDocument, a.AgreedOn, a.User, Agreement = a.ToLite()})
            .ToList();

        agreements.ForEach(ae =>
        {
            var prin = Database.Retrieve<PracticeEntity>(Database.Retrieve<UserEntity>(ae.User.Id).TryMixin<UserCareerMixin>()!.Practice!.Id).PrincipalForNotifications;
            try
            {
                files.Add(("_".Combine(
                    ae.User,
                    ae.AgreedOn.ToString("yyyy.MM.dd"),
                    prin?.ToString() ?? "PrincipalNotSet",
                    "AgreementExport") + ".pdf", 
                    
                    ae.PDFDocument ?? throw new ApplicationException("Agreement " + ae.Agreement + " has no PDF File")));
            }
            catch (Exception ex)
            {
                ex.Data["User"] = ae.User;
                ex.Data["Aggreement"] = ae.Agreement;
                throw;
            }
        });


        var zipStream = CreateZipFromEmbeddedFiles(files);
        return File(zipStream, "application/zip", "Agreement_Export.zip");
    }

    private static MemoryStream CreateZipFromEmbeddedFiles(List<(string FileName, FilePathEmbedded)> files)
    {
        var zipStream = new MemoryStream();
        using (var archive = new ZipArchive(zipStream, ZipArchiveMode.Create, leaveOpen: true))
        {
            foreach (var (fileName, fpe) in files)
            {
                var entry = archive.CreateEntry(fileName, CompressionLevel.Optimal);
                using (var entryStream = entry.Open())
                using (var fileStream = fpe.OpenRead())
                {
                    fileStream.CopyTo(entryStream);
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
