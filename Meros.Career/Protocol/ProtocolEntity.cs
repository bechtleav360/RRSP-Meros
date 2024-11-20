using Signum.Authorization;
using Signum.Files;

namespace Meros.Career.Protocol;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProtocolEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public DateOnly AgreedOn { get; set; } = Clock.Today;

    public ProtocolType Type { get; set; }

    public string Title { get; set; }

    [StringLengthValidator(Max = int.MaxValue, MultiLine = true)]
    public string Text { get; set; }

    [PreserveOrder, NoRepeatValidator]
    [DefaultFileType(nameof(ProtocolFileType.ProtocolAttachment), nameof(ProtocolFileType))]
    public MList<FilePathEmbedded> Attachments { get; set; } = new MList<FilePathEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} - {AgreedOn} - {Title}");
}

[AutoInit]
public static class ProtocolOperation
{
    public static readonly ExecuteSymbol<ProtocolEntity> Save;
    public static readonly DeleteSymbol<ProtocolEntity> Delete;
}

public enum ProtocolType
{
    Feedback,
    InternalNotes
}

[AutoInit]
public static class ProtocolFileType
{
    public static readonly FileTypeSymbol ProtocolAttachment;
}
