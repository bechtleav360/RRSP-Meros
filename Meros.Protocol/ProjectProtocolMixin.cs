using Signum.Mailing.Templates;

namespace Meros.Protocol;


public class DomainProtocolMixin : MixinEntity
{
    DomainProtocolMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public ProjectEmailTemplateEmbedded? EmailTemplate { get; set; }
}

public class ProjectEmailTemplateEmbedded : EmbeddedEntity
{
    public Lite<EmailTemplateEntity> MeetingProtocolInternalEmailTemplate { get; set; }

    public Lite<EmailTemplateEntity> MeetingProtocolExternalEmailTemplate { get; set; }
}
