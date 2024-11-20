using Meros.Project;
using Meros.Project.Orders;
using Signum.Files;
using Signum.Mailing.Templates;

namespace Meros.ISO;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class CommunicationLetterEntity : Entity
{
    public Lite<ProjectEntity>? Project{ get; set; }
    
    public Lite<OrderProjectEntity>? OrderProject{ get; set; }

    public DateOnly Date { get; set; }

    public CommunicationLetterTypeEntity LetterType { get; set; }

    [StringLengthValidator(Max = 200)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine =true)]
    public string Description { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<CommunicationLetterItemEmbedded> Items { get; set; } = new MList<CommunicationLetterItemEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{OrderProject} {LetterType} - {Title}");
}

[AutoInit]
public static class CommunicationLetterOperation
{
    public static readonly ConstructSymbol<CommunicationLetterEntity>.From<OrderProjectEntity> CreateCommunicationLetterFromOrderProject;
    public static readonly ExecuteSymbol<CommunicationLetterEntity> Save;
    public static readonly ExecuteSymbol<CommunicationLetterEntity> SendEmail;
    public static readonly DeleteSymbol<CommunicationLetterEntity> Delete;
}

public class CommunicationLetterItemEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 200)]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Description { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? InternalLink { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? ExternalLink { get; set; }

    [DefaultFileType(nameof(CommunicationLetterFileType.Attachment), nameof(CommunicationLetterFileType))]
    public FilePathEmbedded? Attachment { get; set; }
}

[EntityKind(EntityKind.String, EntityData.Master)]
public class CommunicationLetterTypeEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class CommunicationLetterTypeOperation
{
    public static readonly ExecuteSymbol<CommunicationLetterTypeEntity> Save;
    public static readonly DeleteSymbol<CommunicationLetterTypeEntity> Delete;
}

[AutoInit]
public static class CommunicationLetterFileType
{
    public static readonly FileTypeSymbol Attachment;
}

public class OrderProjectCommunicationLetterMixin : MixinEntity
{
    OrderProjectCommunicationLetterMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<EmailTemplateEntity>? CommunicationLetterEmailTemplate { get; set; }
}

public enum CommunicationLetterMessage
{
    OrderProjectCommunicationLetterEmailTemplateIsNotConfigured
}
