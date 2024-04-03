using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.API;
using Meros.Project;
using Signum.Alerts;

namespace Meros.Protocol;

public class ProtocolController : ControllerBase
{
    [HttpPost("api/protocol/getMissingMembers")]
    public MissingMembersModel GetMissingMembers([FromBody, Required] MissingMemberRequest request)
    {
        Expression<Func<IProjectMember, bool>> IsMember = ipm =>
        ipm is ProjectMemberEntity ? Database.Query<ProjectMemberEntity>().Any(pm => pm.Project.Is(request.project) && pm.User.Is(((ProjectMemberEntity)ipm)!.User)) :
        ipm is ExternalProjectMemberEntity ? Database.Query<ExternalProjectMemberEntity>().Any(epm => epm.Project.Is(request.project) && epm.SimilarTo((ExternalProjectMemberEntity)ipm)) :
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
                Members = combination.OfType<ProjectMemberEntity>().DistinctBy(m => m.User).Select(m => m.ToLite()).ToMList(),
                ExternalMembers = combination.OfType<ExternalProjectMemberEntity>().DistinctBy(m => new {m.FirstName, m.LastName }).Select(m => m.ToLite()).ToMList()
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
                Members = combination.OfType<ProjectMemberEntity>().DistinctBy(m => m.User).Select(m => m.ToLite()).ToMList(),
                ExternalMembers = combination.OfType<ExternalProjectMemberEntity>().DistinctBy(m => new { m.FirstName, m.LastName }).Select(m => m.ToLite()).ToMList()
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
                        (e.Element.Member is ProjectMemberEntity && ((ProjectMemberEntity)e.Element.Member).User.Entity.Email.HasText()) || 
                        (e.Element.Member is ExternalProjectMemberEntity && ((ExternalProjectMemberEntity)e.Element.Member).Email.HasText())
                    )
                )
                .Select(e => new ProjectEmailRecipientEmbedded
                {
                    Name = e.Element.Member.ToString()!,
                    Email = e.Element.Member is ProjectMemberEntity ? ((ProjectMemberEntity)e.Element.Member).User.Entity.Email! :
                        ((ExternalProjectMemberEntity)e.Element.Member).Email!,
                    Selected = true,
                    Source = protocol.ToLite()
                }).ToMList();

            model.Stakeholders = ProjectLogic.EmailRecepients(protocol.Project)
                .Where(e => !(e is Lite<ProjectMemberEntity> || e is Lite<ExternalProjectMemberEntity>))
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

    [HttpPost("api/protocol/importProtocolFromExcel")]
    public MeetingProtocolEntity? ImportProtocolFromExcel([FromBody, Required] ProtocolExcelImportModel model)
    {
        if (model.File == null)
            return null;

        return ProtocolLogic.ImportFromExcel(model);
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
}

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
public class MissingMemberRequest
{
    public Lite<MeetingProtocolEntity>[]? meetings;
    public Lite<ProtocolPointEntity>[]? points;
    public Lite<ProjectEntity>? project;
}
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.



