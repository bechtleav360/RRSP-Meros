using Signum.Mailing.Templates;

namespace Meros.Protocol;


public class ProjectProtocolMixin : MixinEntity
{
    ProjectProtocolMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public PushConfluenceEmbedded? PushConfluence { get; set; }

    public ProjectEmailTemplateEmbedded? EmailTemplate { get; set; }


    public bool EncryptMeetingProtocols { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? EncryptedSecret { get; set; }
}

public class PushConfluenceEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 200)]
    public string Url { get; set; }

    [StringLengthValidator(Max = 100)]
    public string SpaceKey { get; set; }

    [StringLengthValidator(Max = 100)]
    public string ParentPageId { get; set; }
}

public class ProjectEmailTemplateEmbedded : EmbeddedEntity
{
    public Lite<EmailTemplateEntity> MeetingProtocolInternalEmailTemplate { get; set; }

    public Lite<EmailTemplateEntity> MeetingProtocolExternalEmailTemplate { get; set; }

    public Lite<EmailTemplateEntity> StatusReportEmailTemplate { get; set; }

    public Lite<EmailTemplateEntity>? CommunicationLetterEmailTemplate { get; set; }
}
