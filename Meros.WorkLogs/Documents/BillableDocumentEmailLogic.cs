using Signum.Mailing;
using Signum.Authorization;
using Signum.Mailing.Templates;
using Signum.UserAssets.Queries;
using Meros.Project.Orders;

namespace Meros.WorkLogs.Documents;

public static class BillingDocumentEmailLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            EmailModelLogic.RegisterEmailModel<SignatureEmailModel>(() => new EmailTemplateEntity
            {
                DisableAuthorization = true,
                Recipients =
                {
                    new EmailTemplateRecipientEmbedded
                    {
                        Kind = EmailRecipientKind.To,
                        Token = new QueryTokenEmbedded($"Entity.{nameof(BillingDocumentEntity.Order)}.{nameof(OrderProjectEntity.SignatureEmailReceiver)}.{nameof(UserEntity.EmailOwnerData)}")
                    }
                },
                Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
                {
                    Subject = "Signierung DLN (@[Order.Customer.InternalName] @[StartTime:MMMM yyyy])",
                    Text = Encoding.UTF8.GetString(typeof(BillingDocumentEmailLogic).Assembly.GetManifestResourceStream("Meros.WorkLogs.Documents.SignatureEmail.html")!.ReadAllBytes()),
                }).ToMList()
            });


            EmailModelLogic.RegisterEmailModel<SendToAccountEmailModel>(() => new EmailTemplateEntity
            {
                DisableAuthorization = true,
                Recipients =
                {
                    new EmailTemplateRecipientEmbedded
                    {
                        Kind = EmailRecipientKind.To,
                        Token = new QueryTokenEmbedded($"Entity.{nameof(BillingDocumentEntity.Order)}.{nameof(OrderLogic.AccountingEmailOwnerData)}"),

                    }
                },
                Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
                {
                    Subject = "DLN @[Order.Customer.InternalName] @[StartTime:MMMM yyyy]",
                    Text = Encoding.UTF8.GetString(typeof(BillingDocumentEmailLogic).Assembly.GetManifestResourceStream("Meros.WorkLogs.Documents.AccountingEmail.html")!.ReadAllBytes()),
                }).ToMList()
            });
        }
    }
}

public class SignatureEmailModel : EmailModel<BillingDocumentEntity>
{
    public string? Remarks { get; set; }

    public SignatureEmailModel(BillingDocumentEntity entity) : base(entity)
    {
    }
}

public class SendToAccountEmailModel : EmailModel<BillingDocumentEntity>
{
    public string? Remarks { get; set; }

    public SendToAccountEmailModel(BillingDocumentEntity entity) : base(entity)
    {
    }
}
