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

    //[HttpPost("api/CheckIn/export")]
    //public FileStreamResult ExportCheckInPDFZip([Required, FromBody] AgreementDownloadModel adm)//TODO: checkinmodal
    //{

    //}

    [HttpPost("api/Agreement/export")]
    public FileStreamResult ExportAgreementPDFZip([Required, FromBody] AgreementDownloadModel adm)
    {
        var files = new List<(string FileName, FilePathEmbedded)>();
        var agreementsToCreate = Database.RetrieveAll<AgreementEntity>().Where(ae => ae.State == AgreementState.Active && ae.PDFDocument == null).ToList();
        agreementsToCreate.ForEach(ae =>
        {
            var model = new AgreementWordModel(ae);
            var fileContent = model.CreateReportFileContent();
            ae.PDFDocument = new FilePathEmbedded(AgreementFileType.PDFFileType, fileContent.FileName, fileContent.Bytes);
            ae.Save();
        });
        var agreements = Database.RetrieveAll<AgreementEntity>().Where(ae => ae.State == AgreementState.Active)
            .Where(a => adm.DownloadAll || a.User.Entity.Mixin<UserCareerMixin>().Practice.Is(adm.Practice))
            .Select(a => new { a.PDFDocument, a.AgreedOn, a.User, Agreement = a.ToLite(), PrincipalForNotifications = adm.DownloadAll ? null : a.User.Entity.Mixin<UserCareerMixin>().Practice!.Entity.PrincipalForNotifications })
            .ToList();

        agreements.ForEach(ae =>
        {
            try
            {
                files.Add(("-".Combine(
                    ae.User,
                    ae.AgreedOn.ToString("yyyy-MM-dd"),
                    !adm.DownloadAll ? null : (ae.PrincipalForNotifications ?? (object)"PrincipalNotSet"),
                    "AgreementExport") + ".pdf", 
                    
                    ae.PDFDocument ?? throw new ApplicationException("Agreement " + ae.Agreement + " has no PDF File")));
            }
            catch (Exception ex)
            {
                ex.Data["Aggreement"] = ae;
                throw new ApplicationException($"Problem with Exporting Documents with User {ae.User.ToString()}");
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

    [HttpPost("api/career/deleteAllRejectedSkills")]
    public DeleteRejectedSkillsResponse DeleteAllRejectedSkills()
    {

        SkillPermission.ManageSkills.AssertAuthorized();

        var rejectedSkills = Database.Query<SkillEntity>()
            .Where(s => s.State == SkillState.Rejected)
            .ToList();

        var count = rejectedSkills.Count;

        foreach (var skill in rejectedSkills)
        {
            // Use the same cleanup logic as the Delete operation
            Database.MListQuery((CareerPathEntity cp) => cp.SpecificSkills).Where(a => a.Element.Skill.Is(skill)).UnsafeDeleteMList();
            Database.MListQuery((CareerPathStepEntity cp) => cp.SkillLevels).Where(a => a.Element.Skill.Is(skill)).UnsafeDeleteMList();
            Database.MListQuery((ExperienceEntity cp) => cp.UsedSkills).Where(a => a.Element.Is(skill)).UnsafeDeleteMList();
            Database.MListQuery((CertificateEntity ce) => ce.SkillLevels).Where(a => a.Element.Skill.Is(skill)).UnsafeDeleteMList();
            Database.MListQuery((TrainingEntity te) => te.SkillLevels).Where(a => a.Element.Skill.Is(skill)).UnsafeDeleteMList();
            Database.MListQuery((AgreementTargetEntity at) => at.SkillLevels).Where(a => a.Element.Skill.Is(skill)).UnsafeDeleteMList();
            Database.Query<UserSkillEntity>().Where(a => a.Skill.Is(skill)).UnsafeDelete();
            Database.Query<SkillEntity>().Where(se => se.Id == skill.Id).UnsafeDelete();
        }

        return new DeleteRejectedSkillsResponse { DeletedCount = count };
    }

    [HttpPost("api/career/rejectSelectedSkills")]
    public RejectSelectedSkillsResponse RejectSelectedSkills([FromBody] int[] skillIds)
    {
        SkillPermission.ManageSkills.AssertAuthorized();

        // Convert int[] to PrimaryKey list for queries
        var pkIds = skillIds.Select(id => new PrimaryKey(id)).ToList();

        // Get all skills that are NOT Draft (these will be unchanged)
        var unchangedSkills = Database.Query<SkillEntity>()
            .Where(s => pkIds.Contains(s.Id) && s.State != SkillState.Draft)
            .Select(s => new UnchangedSkillInfo
            {
                Name = s.Name,
                CurrentState = s.State.ToString()
            })
            .ToList();

        // Update all Draft skills to Rejected
        var rejectedCount = Database.Query<SkillEntity>()
            .Where(s => pkIds.Contains(s.Id) && s.State == SkillState.Draft)
            .UnsafeUpdate()
            .Set(s => s.State, s => SkillState.Rejected)
            .Execute();

        return new RejectSelectedSkillsResponse
        {
            RejectedCount = rejectedCount,
            UnchangedSkills = unchangedSkills
        };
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
