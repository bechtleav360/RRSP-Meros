using Meros.Career.Agreement;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using Signum.Mailing;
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

}
