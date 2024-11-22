using Signum.Authorization;
using Signum.Files;

namespace Meros.Career.CheckIn;

[EntityKind(EntityKind.Main, EntityData.Transactional), Description("Check-in"), PluralDescription("Check-ins")]
public class CheckInEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public DateOnly AgreedOn { get; set; } = Clock.Today;

    public CheckInType Type { get; set; }

    public string Title { get; set; }

    [StringLengthValidator(Max = int.MaxValue, MultiLine = true)]
    public string Text { get; set; }

    [PreserveOrder, NoRepeatValidator]
    [DefaultFileType(nameof(CheckInFileType.CheckInAttachment), nameof(CheckInFileType))]
    public MList<FilePathEmbedded> Attachments { get; set; } = new MList<FilePathEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} - {AgreedOn} - {Title}");
}

[AutoInit]
public static class CheckInOperation
{
    public static readonly ExecuteSymbol<CheckInEntity> Save;
    public static readonly DeleteSymbol<CheckInEntity> Delete;
}

public enum CheckInType
{
    Feedback,
    InternalNotes
}

[AutoInit]
public static class CheckInFileType
{
    public static readonly FileTypeSymbol CheckInAttachment;
}
