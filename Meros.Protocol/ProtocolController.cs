using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.API;
using Meros.Project;

namespace Meros.Protocol;

public class ProtocolController : ControllerBase
{
    [HttpPost("api/promt/getMissingMembers")]
    public MissingMembersModel GetMissingMembers([FromBody, Required] MissingMemberRequest request)
    {
        Expression<Func<IProjectMember, bool>> Already = ipm =>
        ipm is ProjectMemberEntity ? Database.Query<ProjectMemberEntity>().Any(pm => pm.Project.Is(request.project) && pm.User.Is(((ProjectMemberEntity)ipm)!.User)) :
        ipm is ExternalProjectMemberEntity ? Database.Query<ExternalProjectMemberEntity>().Any(epm => epm.Project.Is(request.project) && epm.SimilarTo((ExternalProjectMemberEntity)ipm)) :
        false;

        if (request.meetings.HasItems())
        {
            var missedParticipants = Database.Query<MeetingProtocolEntity>()
                .Where(mp => request.meetings.Contains(mp.ToLite()))
                .SelectMany(mp => mp.Participants)
                .Where(p => !Already.Evaluate(p.Member))
                .Select(p => p.Member.ToLite())
                .ToList();

            var missedResponsibles = Database.Query<ProtocolPointEntity>()
                .Where(pp => request.meetings.Contains(pp.MeetingProtocol))
                .Where(pp => pp.Responsible != null && !Already.Evaluate(pp.Responsible.Entity))
                .Select(pp => pp.Responsible!)
                .ToList();

            var combination = missedParticipants.Union(missedResponsibles).Distinct();

            return new MissingMembersModel
            {
                Members = combination.OfType<Lite<ProjectMemberEntity>>().ToMList(),
                ExternalMembers = combination.OfType<Lite<ExternalProjectMemberEntity>>().ToMList()
            };
        }

        if (request.points.HasItems())
        {
            var combination = Database.Query<ProtocolPointEntity>()
                .Where(pp => request.points.Contains(pp.ToLite()))
                .Where(pp => pp.Responsible != null && !Already.Evaluate(pp.Responsible.Entity))
                .Select(pp => pp.Responsible!)
                .ToMList();

            return new MissingMembersModel
            {
                Members = combination.OfType<Lite<ProjectMemberEntity>>().ToMList(),
                ExternalMembers = combination.OfType<Lite<ExternalProjectMemberEntity>>().ToMList()
            };
        }

        throw new Exception("Unexpected points and meetings");
    }

    [HttpGet("~/api/promt/getMeetingProtocolEmailRecipients/{protocolId}")]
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

    [HttpPost("api/promt/validateProjectSecret")]
    public bool ValidateProjectSecret([FromBody, Required] ProjectSecret projectSecret)
    {
        var secret = projectSecret.project.InDB(p => p.Mixin<ProjectProtocolMixin>().EncryptedSecret);
        return secret != null && secret.Equals(projectSecret.secretKey);
    }

    [HttpPost("api/promt/changeProjectCryptoPass")]
    public ActionResult<EntityPackTS>? ChangeProjectCryptoPass([FromBody, Required] ChangeCryptoPass changeCryptoPass)
    {
        using (var tr = new Transaction())
        using (OperationLogic.AllowSave<MeetingProtocolEntity>())
        using (OperationLogic.AllowSave<ProtocolPointEntity>())
        {
            var result = changeCryptoPass.project.ExecuteLite(MeetingProtocolOperation.ChangeEncryptionPassword, new ProjectSecretKeyModel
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

    [HttpPost("api/promt/importProtocolFromExcel")]
    public MeetingProtocolEntity? ImportProtocolFromExcel([FromBody, Required] ProtocolExcelImportModel model)
    {
        if (model.File == null)
            return null;

        return ProtocolLogic.ImportFromExcel(model);
    }

    [HttpGet("api/promt/downloadExcelTemplate")]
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

public class ProjectSecret
{
    public Lite<ProjectEntity> project;
    public string secretKey;
}

public class ChangeCryptoPass
{
    public Lite<ProjectEntity> project;
    public string oldSecretKey;
    public string newSecretKey;
    public MeetingProtocolEntity[] meetingProtocols;
    public ProtocolPointEntity[] protocolPoints;
}
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.



