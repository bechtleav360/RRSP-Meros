using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.Engine.Sync;
using Signum.API;
using Meros.Project;
using Signum.Word;
using Microsoft.Azure.Amqp;

namespace Meros.Financials;

public class ProMTController : ControllerBase
{
    //[HttpGet("api/promt/getContactListTemplate/{projectId}")]
    //public Lite<WordTemplateEntity>? GetContactListTemplate(int projectId)
    //{
    //    var template = Database.Query<StakeholderTemplateEntity>().Where(t => t.Domain.Id == projectId).FirstOrDefault();

    //    return template?.Template ?? StakeholderLogic.ContactTemplate;
    //}
}
