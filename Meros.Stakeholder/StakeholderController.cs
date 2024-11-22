using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.Engine.Sync;
using Signum.API;
using Meros.Project;
using Signum.Word;
using Microsoft.Azure.Amqp;

namespace Meros.Stakeholder;

public class ProMTController : ControllerBase
{
    [HttpGet("api/promt/getContactListTemplate/{projectId}")]
    public Lite<WordTemplateEntity>? GetContactListTemplate(int projectId)
    {
        var template = Database.Query<ProjectStakeholderTemplateEntity>().Where(t => t.Project.Id == projectId).FirstOrDefault();

        return template?.Template ?? StakeholderLogic.ContactTemplate;
    }
}
