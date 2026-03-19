using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.API;
using Meros.Project;
using Signum.Alerts;
using Meros.Project.Portfolio;
using Meros.Project.Program;
using Signum.Dashboard;
using Signum.Excel;

namespace Meros.Protocol;

public class ProtocolController : ControllerBase
{
    [HttpPost("api/protocol/getMissingMembers")]
    public MissingMembersModel GetMissingMembers([FromBody, Required] MissingMemberRequest request)
    {
        Expression<Func<IDomainMember, bool>> IsMember = ipm =>
        ipm is MemberEntity ? Database.Query<MemberEntity>().Any(pm => pm.Domain.Is(request.project) && pm.User.Is(((MemberEntity)ipm)!.User)) :
        ipm is ExternalMemberEntity ? Database.Query<ExternalMemberEntity>().Any(epm => epm.Domain.Is(request.project) && epm.SimilarTo((ExternalMemberEntity)ipm)) :
        false;

        if (request.meetings.HasItems())
        {
            var missedParticipants = Database.Query<MeetingProtocolEntity>()
                .Where(mp => request.meetings.Contains(mp.ToLite()))
                .SelectMany(mp => mp.Participants)
                .Where(p => !IsMember.Evaluate(p.Member))
                .Select(p => p.Member)
                .ToList();

            var missedResponsibles = Database.Query<ProtocolPointEntity>()
                .Where(pp => request.meetings.Contains(pp.MeetingProtocol))
                .Where(pp => pp.Responsible != null && !IsMember.Evaluate(pp.Responsible.Entity))
                .Select(pp => pp.Responsible!.Entity)
                .ToList();

            var combination = missedParticipants.Union(missedResponsibles).Distinct().OrderBy(p => p.ToString());

            return new MissingMembersModel
            {
                Members = combination.OfType<MemberEntity>().DistinctBy(m => m.User).Select(m => m.ToLite()).ToMList(),
                ExternalMembers = combination.OfType<ExternalMemberEntity>().DistinctBy(m => new {m.FirstName, m.LastName }).Select(m => m.ToLite()).ToMList()
            };
        }

        if (request.points.HasItems())
        {
            var combination = Database.Query<ProtocolPointEntity>()
                .Where(pp => request.points.Contains(pp.ToLite()))
                .Where(pp => pp.Responsible != null && !IsMember.Evaluate(pp.Responsible.Entity))
                .Select(pp => pp.Responsible!.Entity)
                .Distinct()
                .OrderBy(pp => pp.ToString())
                .ToMList();

            return new MissingMembersModel
            {
                Members = combination.OfType<MemberEntity>().DistinctBy(m => m.User).Select(m => m.ToLite()).ToMList(),
                ExternalMembers = combination.OfType<ExternalMemberEntity>().DistinctBy(m => new { m.FirstName, m.LastName }).Select(m => m.ToLite()).ToMList()
            };
        }

        throw new Exception("Unexpected points and meetings");
    }

    [HttpGet("~/api/protocol/getMeetingProtocolEmailRecipients/{protocolId}")]
    public ProtocolEmailRecipientsModel getMeetingProtocolEmailRecipients(int protocolId)
    {
        var protocol = Lite.Create<MeetingProtocolEntity>(protocolId).Retrieve();
        var model = new ProtocolEmailRecipientsModel();
        using (AuthLogic.Disable())
        {
            model.Participants = Database.MListQuery((MeetingProtocolEntity mp) => mp.Participants)
                .Where(e =>
                    e.Parent.Is(protocol) && 
                    (
                        (e.Element.Member is MemberEntity && ((MemberEntity)e.Element.Member).User.Entity.Email.HasText()) || 
                        (e.Element.Member is ExternalMemberEntity && ((ExternalMemberEntity)e.Element.Member).Email.HasText())
                    )
                )
                .Select(e => new ProjectEmailRecipientEmbedded
                {
                    Name = e.Element.Member.ToString()!,
                    Email = e.Element.Member is MemberEntity ? ((MemberEntity)e.Element.Member).User.Entity.Email! :
                        ((ExternalMemberEntity)e.Element.Member).Email!,
                    Selected = true,
                    Source = protocol.ToLite()
                }).ToMList();

            model.Stakeholders = ProjectLogic.EmailRecepients((Lite<ProjectEntity>)protocol.Domain)
                .Where(e => !(e is Lite<MemberEntity> || e is Lite<ExternalMemberEntity>))
                .Select(e => new ProjectEmailRecipientEmbedded
                {
                    Name = e.Name,
                    Email = e.Email,
                    Selected = false,
                    Source = protocol.ToLite()
                }).ToMList();

            return model;
        }
    }

    [HttpPost("api/protocol/getProtocolEmailBody")]
    public string? GetProtocolEmailBody([FromBody, Required] ProtocolEmailRecipientsModel model)
    {
        return ProtocolLogic.GetProtocolEmailBody(model);
    }

    [HttpGet("api/protocol/downloadExcelTemplate")]
    public FileStreamResult DownloadExcelTemplate()
    {
        using (AuthLogic.Disable())
        {
            var file = ProtocolLogic.ExcelTemplate;
            if (file == null)
                throw new InvalidOperationException(ProtocolMessage.ExcelTemplateIsNotDefined.NiceToString());

            return MimeMapping.GetFileStreamResult(new MemoryStream(file.BinaryFile), file.FileName);
        }
    }

    [HttpPost("api/promt/changeProjectCryptoPass")]
    public ActionResult<EntityPackTS>? ChangeProjectCryptoPass([FromBody, Required] ChangeCryptoPass changeCryptoPass)
    {
        using (var tr = new Transaction())
        using (OperationLogic.AllowSave<MeetingProtocolEntity>())
        using (OperationLogic.AllowSave<ProtocolPointEntity>())
        {
            var result = changeCryptoPass.project.ExecuteLite(ProjectProtocolOperation.ChangeEncryptionPassword, new ProjectSecretKeyModel
            {
                OldKey = changeCryptoPass.oldSecretKey,
                NewKey = changeCryptoPass.newSecretKey
            });
            changeCryptoPass.meetingProtocols.SaveList();
            changeCryptoPass.protocolPoints.SaveList();
            tr.Commit();
            return SignumServer.GetEntityPack(result);
        }
    }


#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
    public class ChangeCryptoPass
    {
        public Lite<ProjectEntity> project;
        public string oldSecretKey;
        public string newSecretKey;
        public MeetingProtocolEntity[] meetingProtocols;
        public ProtocolPointEntity[] protocolPoints;
    }
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.



#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
    public class RangeEventsRequest
    {
        public string AuthToken;
        public DateOnly Start;
        public DateOnly End;
    }
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

    [HttpPost("api/rangeEvents")]
    public Task<List<OutlookEvent>> GetRangeEvents([FromBody, Required] RangeEventsRequest req, CancellationToken token)
    {
        return ProtocolLogic.GetRangeEvents(req.Start, req.End, req.AuthToken, token);
    }

    [HttpGet("api/protocol/getMilestonesInfo")]
    public List<MilestoneInfo> GetMilestonesInfo()
    {
        List<MilestoneInfo> milestones = UserMilestonesInfo();
        return milestones;
    }

    private static List<MilestoneInfo> UserMilestonesInfo()
    {
        return UserEntity.Current.Retrieve().Milestones().Select(m => new MilestoneInfo
        {
            Milestone = m.ToLite(),
            Lite = m.Domain,
            Parent = m.Domain.Parent(),
            Level = m.Domain.RetrieveFromCache().Level(),
            Dashboard = m.Domain.RetrieveFromCache().DefaultDashboard ?? (
                m.Domain is Lite<ProjectEntity> ? ProjectLogic.ConfiguredDefaultDashboard :
                m.Domain is Lite<ProgramEntity> ? ProgramLogic.ConfiguredDefaultDashboard :
                m.Domain is Lite<PortfolioEntity> ? PortfolioLogic.ConfiguredDefaultDashboard :
                null),
            Name = m.Name,
            TargetDate = m.TargetDate,
            Description = m.Description,
            Order = m.Order,
            Progress = m.Progress,
        }).ToList();
    }

    [HttpGet("api/protocol/exportMilestonesToExcel")]
    public FileStreamResult ExportMilestonesToExcel()
    {
        var milestones = UserMilestonesInfo().Select(m => new MilestoneInfoExport 
        { 
            Domain = ExcelHelpers.SanitizeXmlString(m.Lite.ToString()),
            Name = ExcelHelpers.SanitizeXmlString(m.Name),
            TargetDate = m.TargetDate,
            Description = ExcelHelpers.SanitizeXmlString(ExcelHelpers.ConvertHtmlToPlainText(m.Description ?? "")),
            Progress = m.Progress        
        }).ToList();
        byte[] binaryFile = PlainExcelGenerator.WritePlainExcel<MilestoneInfoExport>(milestones);

        var fileName = $"My Milestones - {UserEntity.Current.Retrieve().UserName}.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }
}

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
public class MissingMemberRequest
{
    public Lite<MeetingProtocolEntity>[]? meetings;
    public Lite<ProtocolPointEntity>[]? points;
    public Lite<ProjectEntity>? project;
}
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

public class MilestoneInfo
{
    public Lite<MilestoneEntity> Milestone;
    public Lite<IDomainEntity> Lite;
    public Lite<IDomainEntity>? Parent;
    public DomainLevel Level;
    public Lite<DashboardEntity>? Dashboard;
    public string Name;
    public DateOnly? TargetDate;
    public string? Description;
    public int Order;
    public decimal Progress;
}

public class MilestoneInfoExport
{
    public string Name;
    public DateOnly? TargetDate;
    public string? Description;
    public decimal Progress;
    public string Domain;
}
