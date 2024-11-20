using Microsoft.AspNetCore.Html;
using Signum.Authorization.ActiveDirectory;
using Signum.Authorization;
using Signum.Files;
using Signum.Mailing;
using Signum.Mailing.Templates;
using Signum.Templating;
using Signum.Utilities.Reflection;
using System.Globalization;
using Meros.Project;
using Signum.Authorization.ActiveDirectory.Azure;
using Meros.Project.Orders;

namespace Meros.ISO;

public static class CommunicationLetterLogic
{
    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm communicationLetterFolder)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<CommunicationLetterEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.LetterType,
                    e.Title,
                    e.Date,
                    e.Description,
                    e.Project
                });

            CommunicationLetterGraph.Register();

            EmailModelLogic.RegisterEmailModel<CommunicationLetterEmailModel>(null);

            sb.Include<CommunicationLetterTypeEntity>()
                  .WithSave(CommunicationLetterTypeOperation.Save)
                  .WithDelete(CommunicationLetterTypeOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                  });
            FileTypeLogic.Register(CommunicationLetterFileType.Attachment, communicationLetterFolder);

        }
    }


    public class CommunicationLetterGraph : Graph<CommunicationLetterEntity>
    {
        public static void Register()
        {
            new ConstructFrom<OrderProjectEntity>(CommunicationLetterOperation.CreateCommunicationLetterFromOrderProject)
            {
                Construct = (order, args) =>
                {
                    return new CommunicationLetterEntity
                    {
                        OrderProject = order.ToLite(),
                        Date = Clock.Now.ToDateOnly(),
                        Items = new MList<CommunicationLetterItemEmbedded>()
                    };
                }
            }.Register();

            new Execute(CommunicationLetterOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Execute(CommunicationLetterOperation.SendEmail)
            {
                CanExecute = (cl) => cl.OrderProject?.InDB(pr => pr.Mixin<OrderProjectCommunicationLetterMixin>().CommunicationLetterEmailTemplate) == null ? CommunicationLetterMessage.OrderProjectCommunicationLetterEmailTemplateIsNotConfigured.NiceToString() : null,

                Execute = (cl, args) =>
                {
                    var user = UserEntity.Current.Retrieve();
                    if (user.Email == null)
                        throw new ApplicationException(ProjectMessage.CurrentUserEmailIsEmpty.NiceToString());

                    var model = args.GetArg<StakeholderEmailRecipientsModel>();

                    using (AuthLogic.Disable())
                    using (SignumTokenCredentials.OverrideAuthenticationProvider(model.AccessToken))
                    {
                        var recipients = model.Stakeholders.Where(s => s.Selected).ToList();
                        recipients.ForEach(r =>
                        {
                            var emailModel = new CommunicationLetterEmailModel(cl, r);
                            var template = cl.OrderProject!.InDB(sr => sr.Mixin<OrderProjectCommunicationLetterMixin>().CommunicationLetterEmailTemplate!);
                            var email = EmailTemplateLogic.CreateEmailMessage(template, cl, emailModel, CultureInfo.GetCultureInfo("de-DE")).SingleEx();
                            email.Attachments.AddRange(cl.Items.Select(cli => new EmailAttachmentEmbedded
                            {
                                File = new FilePathEmbedded(CommunicationLetterFileType.Attachment, cli.Attachment!)
                            }));

                            emailModel.SendMail();
                        });
                    }
                },
            }.Register();

            new Delete(CommunicationLetterOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}

public class CommunicationLetterEmailModel : EmailModel<CommunicationLetterEntity>
{
    public ProjectEmailRecipientEmbedded Recipient { get; set; }
    public CommunicationLetterEmailModel(CommunicationLetterEntity entity, ProjectEmailRecipientEmbedded recipient) : base(entity)
    {
        this.Recipient = recipient;
    }

    public override EmailOwnerData? GetFrom()
    {
        return UserEntity.Current.Retrieve().EmailOwnerData;
    }

    public override List<EmailOwnerRecipientData> GetRecipients()
    {
        var od = new EmailOwnerData
        {
            Email = Recipient.Email,
            DisplayName = Recipient.Name,
        };

        return new List<EmailOwnerRecipientData> { new EmailOwnerRecipientData(od) { Kind = EmailRecipientKind.To } };
    }

    public HtmlString Items(TextTemplateParameters tp)
    {

        var isExternal = this.Recipient.Email.EndsWith("@bechtle.com", StringComparison.OrdinalIgnoreCase);
        StringBuilder sb = new StringBuilder();

        sb.AppendLine($"""
            <table>
                <thead>
                    <tr>
                        <td>{ReflectionTools.GetPropertyInfo((CommunicationLetterItemEmbedded cli) => cli.Name).NiceName()}</td>
                        <td>{ReflectionTools.GetPropertyInfo((CommunicationLetterItemEmbedded cli) => cli.Description).NiceName()}</td>
                        <td>{ReflectionTools.GetPropertyInfo((CommunicationLetterItemEmbedded cli) => cli.ExternalLink).NiceName()}</td>
                    </tr>
                </thead>
            """);


        this.Entity.Items.ForEach(i =>
        {
            var link = isExternal ? i.ExternalLink : i.InternalLink;
            sb.AppendLine($"""
                <tr>
                    <td>{i.Name}</td>
                    <td>{i.Description}</td>
                    <td><a href="{link}">view</a></td>
                </tr>
            """);
        });

        sb.AppendLine("</table>");
        return new HtmlString(sb.ToString());
    }
}
