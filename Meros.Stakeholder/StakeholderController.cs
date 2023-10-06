using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.Engine.Sync;
using Signum.API;
using Meros.Project;
using Signum.Word;

namespace Meros.Stakeholder;

public class ProMTController : ControllerBase
{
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

    [HttpGet("api/promt/getContactListTemplate/{projectId}")]
    public Lite<WordTemplateEntity>? GetContactListTemplate(int projectId)
    {
        var template = Database.Query<ProjectStakeholderTemplateEntity>().Where(t => t.Project.Id == projectId).FirstOrDefault();

        return template?.Template ?? StakeholderLogic.ContactTemplate;
    }

}
