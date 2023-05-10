using Signum.Mailing;
using Signum.Authorization;
using Signum.Mailing.Templates;
using Signum.UserAssets.Queries;

namespace Agile360.License;

public static class LicenseEmailLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            EmailModelLogic.RegisterEmailModel<LicenseAboutToExpireEmailModel>(() => CreateStandardMailTemplate("License @[Entity.Name] is about to expire", "Agile360.License.LicenseAboutToExpireEmail.html"));

            EmailModelLogic.RegisterEmailModel<LicenseExpiredEmailModel>(() => CreateStandardMailTemplate("License @[Entity.Name] expired", "Agile360.License.ExpiredEmail.html"));

            EmailModelLogic.RegisterEmailModel<LicenseAutomaticallyRenewedEmailModel>(() => CreateStandardMailTemplate("License @[Entity.Name] renewed at @[StartTime:MMMM yyyy]", "Agile360.License.RenewedEmail.html"));
            
            EmailModelLogic.RegisterEmailModel<UserRemovedFromLicenseEmailModel>(() => CreateStandardMailTemplate("You got removed from License @[Entity.Name] on @[StartTime:MMMM yyyy]", "Agile360.License.UserRemovedEmail.html"));
            
            EmailModelLogic.RegisterEmailModel<UserAddedToLicenseEmailModel>(() => CreateStandardMailTemplate("You got added to License @[Entity.Name] on @[StartTime:MMMM yyyy]", "Agile360.License.UserAddedEmail.html"));
        }

        static EmailTemplateEntity CreateStandardMailTemplate(string subject, string manifest) => new EmailTemplateEntity
        {
            DisableAuthorization = true,
            Recipients =
                {
                    new EmailTemplateRecipientEmbedded
                    {
                        Kind = EmailRecipientKind.To,
                        Token = new QueryTokenEmbedded($"Entity.{nameof(LicenseEntity.PersonInCharge)}.Element.{nameof(UserEntity.EmailOwnerData)}"),
                    }
                },
            MessageFormat = EmailMessageFormat.HtmlComplex,
            Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
            {
                Subject = subject,
                Text = Encoding.UTF8.GetString(typeof(LicenseEmailLogic).Assembly.GetManifestResourceStream(manifest)!.ReadAllBytes()),
            }).ToMList()
        };
    }
}

public class LicenseAboutToExpireEmailModel : EmailModel<LicenseEntity>
{
    public LicenseAboutToExpireEmailModel(LicenseEntity entity) : base(entity)
    {
    }
}

public class LicenseExpiredEmailModel : EmailModel<LicenseEntity>
{
    public LicenseExpiredEmailModel(LicenseEntity entity) : base(entity)
    {
    }
}


public class LicenseAutomaticallyRenewedEmailModel : EmailModel<LicenseEntity>
{
    public LicenseAutomaticallyRenewedEmailModel(LicenseEntity entity) : base(entity)
    {
    }
}

public class UserRemovedFromLicenseEmailModel : EmailModel<LicenseEntity>
{
    public string LicenseKey { get; set; }
    public Lite<UserEntity> User { get; set; }
    public Lite<LicenseProductEntity> Product { get; set; }

    public UserRemovedFromLicenseEmailModel(LicenseEntity entity, string licenseKey, Lite<UserEntity> user, Lite<LicenseProductEntity> product) : base(entity)
    {
        LicenseKey = licenseKey;
        User = user;
        Product = product;
    }
}

public class UserAddedToLicenseEmailModel : EmailModel<LicenseEntity>
{
    public string LicenseKey { get; set; }
    public Lite<UserEntity> User { get; set; }
    public Lite<LicenseProductEntity> Product { get; set; }

    public UserAddedToLicenseEmailModel(LicenseEntity entity, string licenseKey, Lite<UserEntity> user, Lite<LicenseProductEntity> product) : base(entity)
    {
        LicenseKey = licenseKey;
        User = user;
        Product = product;
    }
}
