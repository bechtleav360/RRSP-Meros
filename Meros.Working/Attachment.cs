using Signum.Alerts;
using Signum.Authorization;
using Signum.Files;

namespace Agile360.Working;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class AttachmentEntity : Entity
{
    public Lite<TaskEntity> Task { get; set; }

    public Lite<UserEntity> User { get; set; }

    public DateTime CreationDate { get; set; } = Clock.Now;

    public Lite<CommentEntity>? Comment { get; set; }

    [DefaultFileType(nameof(AttachmentFileType.Attachment), nameof(AttachmentFileType))]
    public FilePathEmbedded File { get; set; }

    public AttachmentType Type { get; set; }

    public Guid? TfsLegacyId { get; set; }

    public string? JiraLegacyId { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Type) && Comment != null && Type != AttachmentType.InlineImage)
            return ValidationMessage._0ShouldBe12.NiceToString(pi.NiceName(), ComparisonType.EqualTo.NiceToString(), AttachmentType.InlineImage.NiceToString());

        return base.PropertyValidation(pi);
    }
}

public enum AttachmentType
{
    File,
    Image,
    InlineImage,
}

[AutoInit]
public static class AttachmentFileType
{
    public static readonly FileTypeSymbol Attachment;
}

[AutoInit]
public static class AttachmentOperation
{
    public static readonly ExecuteSymbol<AttachmentEntity> Save;
    public static readonly DeleteSymbol<AttachmentEntity> Delete;
}

[AutoInit]
public static class AttachmentAlert
{
    public static readonly AlertTypeSymbol AttachmentCreated;
    public static readonly AlertTypeSymbol AttachmentDeleted;
}

public enum AttachmentAlertMessage
{
    [Description("New attachment [Target] created in {0}")]
    NewAttachmentTargetCreatedIn0,

    [Description("Attachment [Target:{0}] deleted in {1}")]
    AttachmentTarget0DeletedIn1
}
