using Agile360.ProMT;
using Agile360.Working;
using Signum.Authorization;
using Signum.Word;
using Signum.Files;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.Engine.Sync;
using Signum.Entities.Reflection;
using Signum.API;

namespace Agile360.App.Development;

public class ProMTController : ControllerBase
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

        if (request.risks.HasItems())
        {
            var reporters = Database.Query<ProjectRiskEntity>()
                .Where(pr => request.risks.Contains(pr.ToLite()))
                .Where(pr => pr.RiskReporter != null && !Already.Evaluate(pr.RiskReporter.Entity))
                .Select(pp => pp.RiskReporter!)
                .ToList();

            var owners = Database.Query<ProjectRiskEntity>()
                .Where(pr => request.risks.Contains(pr.ToLite()))
                .Where(pr => pr.RiskOwner != null && !Already.Evaluate(pr.RiskOwner.Entity))
                .Select(pp => pp.RiskOwner!)
                .ToList();

            var combination = reporters.Union(owners).Distinct().ToList();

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
                }).ToMList();

            model.Stakeholders =  Database.Query<StakeholderEntity>().Where(s => s.Project.Is(protocol.Project) && s.Email.HasText())
                .Select(s => new ProjectEmailRecipientEmbedded
                {
                    Name = s.Name,
                    Email = s.Email!,
                }).ToMList();
            return model;
        }
    }

    [HttpGet("~/api/promt/getStakeholderEmailRecipients/{projectId}")]
    public StakeholderEmailRecipientsModel getStakeholderEmailRecipients(int projectId)
    {
        var project = Lite.Create<ProjectEntity>(projectId);
        var model = new StakeholderEmailRecipientsModel();
        using (AuthLogic.Disable())
        {
            model.Stakeholders = Database.Query<StakeholderEntity>().Where(s => s.Project.Is(project) && s.Email.HasText())
                .Select(s => new ProjectEmailRecipientEmbedded
                {
                    Name = s.Name,
                    Email = s.Email!,
                    Selected = true,
                }).ToMList();
            return model;
        }
    }

    [HttpGet("api/promt/getRiskTemplate/{onlyPercent}")]
    public Lite<WordTemplateEntity>? GetRiskTemplate(bool onlyPercent)
    {
        return onlyPercent ? Starter.Configuration.Value.RiskManagementPercentReportTemplate : Starter.Configuration.Value.RiskManagementReportTemplate;
    }

    [HttpGet("api/promt/getContactListTemplate")]
    public Lite<WordTemplateEntity>? GetContactListTemplate()
    {
        return Starter.Configuration.Value.ContactPersonReportTemplate;
    }

    [HttpPost("api/promt/usersPlans")]
    public List<DayPlanEntity> UsersPlans([FromBody, Required] ResourcePlanRequest model)
    {
        return GetRangePlans(model);
    }

    private static List<DayPlanEntity> GetRangePlans(ResourcePlanRequest model)
    {
        if (model.UserOrGroup is Lite<UserEntity> u)
        {
            return Database.Query<DayPlanEntity>().Where(p => p.User.Is(u) && p.Date >= model.StartDate && p.Date <= model.EndDate).ToList();
        }

        if (model.UserOrGroup is Lite<PlanningGroupEntity> pg)
        {
            return (from g in pg.InDB()
                    from d in Database.Query<DayPlanEntity>()
                    where g.Users.Contains(d.User) && d.Date >= model.StartDate && d.Date <= model.EndDate
                    select d).ToList();
        }

        throw new UnexpectedValueException(model.UserOrGroup);
    }

    [HttpPost("api/promt/savePlans")]
    public void SavePlans([FromBody, Required] SavePlansRequest request)
    {
        var model = request.model;
        var newPlan = request.plans.ToDictionary(p => (p.Date, p.User));

        var oldPlan = GetRangePlans(model).ToDictionary(p => (p.Date, p.User));

        using (Transaction tr = new Transaction())
        {
            Synchronizer.Synchronize(
               newPlan,
               oldPlan,
                (d, np) => np.Execute(DayPlanOperation.Save),
                (d, op) => op.Delete(DayPlanOperation.Delete),
                (d, np, op) =>
                {
                    if (np.IsNew)
                        op.Delete(DayPlanOperation.Delete);

                    if (GraphExplorer.IsGraphModified(np))
                        np.Execute(DayPlanOperation.Save);
                });

            tr.Commit();
        }
    }

    [HttpPost("api/promt/createDefaultPlans")]
    public void CreateDefaultPlans([FromBody, Required] UserWorkLoadModel model)
    {
        //var days = Enumerable.Range(0, 1 + model.EndDate.DayNumber - model.StartDate.DayNumber)
        //  .Select(offset => model.StartDate.AddDays(offset))
        //  .ToList();

        //var user = model.UserOrGroup != null && model.UserOrGroup is Lite<UserEntity> ? model.UserOrGroup : null;
        //var group = model.UserOrGroup != null && model.UserOrGroup is Lite<PlanningGroupEntity> ? model.UserOrGroup : null;

        //var currentPlans = Database.Query<DayPlanEntity>()
        //    .Where(p => p.Date >= model.StartDate && p.Date <= model.EndDate && 
        //        (user == null || p.User.Is(user)) && (group == null || p.User.Entity.PlanningGroups().Any(pg => pg.Is(group))))
        //    .Select(p => new { p.Date, p.User }).GroupToDictionary(a => a.User.Key(), a => a.Date);

        //var newPlans = new List<DayPlanEntity>();

        //using (Transaction tr = new Transaction())
        //{
        //    if(model.UserOrGroup == null)
        //    {                
        //        var defaultPlans = Database.Query<DefaultWeeklyProjectPlanEntity>().GroupToDictionary(d => d.User.Key());

        //        var contracts = Database.Query<UserEntity>().Where(u => u.State != UserState.Deactivated)
        //            .Select(u => new { u, u.Mixin<UserMixin>().Contract!.Entity.AverageWorkDay }).ToDictionary(p => p.u.ToLite().Key(), p => p.AverageWorkDay);

        //        Database.Query<UserEntity>().Where(u => u.State != UserState.Deactivated).ToList().ForEach(u =>
        //        {
        //            var key = u.ToLite().Key();
        //            var up = currentPlans.TryGetC(key);
                    
        //            var projectsPlans = defaultPlans.TryGetC(key)?.Select(dp => new ProjectPlanEmbedded
        //            {
        //                Project = dp.Project,
        //                Label = dp.Label,
        //                Time = dp.Time / 5,
        //            }).ToMList();

        //            contracts.TryGetValue(key, out decimal contract);

        //            var plans = days.Where(d => (up == null || !up.Contains(d)) && d.DayOfWeek != DayOfWeek.Saturday && d.DayOfWeek != DayOfWeek.Sunday)
        //            .Select(d => new DayPlanEntity
        //            { 
        //                User = u.ToLite(),
        //                Date = d,
        //                AvailableTime = contract > 0 ? contract  : 8,
        //                ProjectPlans = projectsPlans != null ? projectsPlans : new MList<ProjectPlanEmbedded>(),                   
        //            }).ToList();
        //            newPlans.AddRange(plans);
        //        });
        //    }
        //    else
        //    {

        //    }
        //    newPlans.BulkInsertQueryIds(p => new {p.User, p.Date});
        //    tr.Commit();
        //}
    }

    [HttpPost("api/promt/exportPlansToExcel")]
    public FileStreamResult ExportPlansToExcel([FromBody, Required] SavePlansRequest request)
    {
        byte[] binaryFile = DayPlanLogic.CreateExcelByAmounts(request);

        var fileName = $"{request.model.UserOrGroup} resource planning.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }

    [HttpPost("api/promt/syncOutlookVacations")]
    public Task<string> SyncOutlookVacations([FromBody, Required] string reqToken, CancellationToken token)
    {
        return DayPlanLogic.SyncOutlookEvents(reqToken, token);
    }

    [HttpPost("api/promt/validateProjectSecret")]
    public bool ValidateProjectSecret([FromBody, Required] ProjectSecret projectSecret)
    {
        var secret = projectSecret.project.InDB(p => p.EncryptedSecret);
        return secret != null && secret.Equals(projectSecret.secretKey);
    }

    [HttpPost("api/promt/changeProjectCryptoPass")]
    public ActionResult<EntityPackTS>? ChangeProjectCryptoPass([FromBody, Required] ChangeCryptoPass changeCryptoPass)
    {
        using (var tr = new Transaction())
        using (OperationLogic.AllowSave<MeetingProtocolEntity>())
        using (OperationLogic.AllowSave<ProtocolPointEntity>())
        {
            var result = changeCryptoPass.project.ExecuteLite(ProjectOperation.ChangeEncryptionPassword, new ProjectSecretKeyModel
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

    [HttpPost("api/promt/exportDocumentQMToExcel")]
    public FileStreamResult ExportDocumentQMToExcel([FromBody, Required] Lite<ProjectEntity> project)
    {
        byte[] binaryFile = DocumentQMLogic.CreateExcel(project);

        var fileName = $"{project} documents.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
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
            var file = Starter.Configuration.Value.MeetingProtocolExcelTemplate;
            if (file == null)
                throw new InvalidOperationException(ProtocolMessage.ExcelTemplateIsNotDefined.NiceToString());

            return MimeMapping.GetFileStreamResult(new MemoryStream(file.BinaryFile), file.FileName);
        }
    }
}

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
public class MissingMemberRequest
{
    public Lite<MeetingProtocolEntity>[]? meetings;
    public Lite<ProtocolPointEntity>[]? points;
    public Lite<ProjectRiskEntity>[]? risks;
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



