using Signum.Alerts;
using Signum.Authorization;

namespace Meros.Tasks;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class CommentEntity : Entity, ITextWithImagesEntity
{
    public Lite<UserEntity> User { get; set; }

    public DateTime CreationDate { get; set;  } = Clock.Now;

    public Lite<TaskEntity> Task { get; set; }

    public long? LegacyId { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string Text { get; set; }
    
    string? ITextWithImagesEntity.TextWithImages
    {
        get => Text;
        set => Text = value ?? "";
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} {CreationDate.ToShortDateString()}");
}

public interface ITextWithImagesEntity : IEntity
{
    string? TextWithImages { get; set; }
}

[AutoInit]
public static class CommentOperation
{
    public static readonly ExecuteSymbol<CommentEntity> Save;
    public static readonly DeleteSymbol<CommentEntity> Delete;
}

[AutoInit]
public static class CommentAlert
{
    public static readonly AlertTypeSymbol CommentCreated;
    public static readonly AlertTypeSymbol CommentModified;
    public static readonly AlertTypeSymbol CommentDeleted;
}

public enum CommentAlertMessage
{
    [Description("New comment [Target] created in {0}")]
    NewCommentTargetCreatedIn0,

    [Description("Comment [Target] modified in {0}")]
    CommentTargetModifiedIn0,

    [Description("Comment [Target:{0}] deleted in {1}")]
    CommentTarget0DeletedIn1,
}
