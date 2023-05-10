using Agile360.Billing;
using Signum.Mailing;
using Signum.Authorization;
using Signum.Mailing.Templates;
using Signum.UserAssets.Queries;

namespace Agile360.Billing;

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
                        Token = new QueryTokenEmbedded($"Entity.{nameof(BillingDocumentEntity.Order)}.{nameof(OrderEntity.SignatureEmailReceiver)}.{nameof(UserEntity.EmailOwnerData)}")
                    }
                },
                Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
                {
                    Subject = "Signierung DLN (@[Order.Customer.InternalName] @[StartTime:MMMM yyyy])",
                    Text = Encoding.UTF8.GetString(typeof(BillingDocumentEmailLogic).Assembly.GetManifestResourceStream("Agile360.Billing.SignatureEmail.html")!.ReadAllBytes()),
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
                    Text = Encoding.UTF8.GetString(typeof(BillingDocumentEmailLogic).Assembly.GetManifestResourceStream("Agile360.Billing.AccountingEmail.html")!.ReadAllBytes()),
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
