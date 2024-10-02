using Signum.Authorization;
using Signum.Files;
using Signum.Utilities.Reflection;

namespace Meros.Videos;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class VideoEntity : Entity, ITextWithImagesEntity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [DefaultFileType(nameof(VideoFileType.VideoThumbnails), nameof(VideoFileType))]
    public FilePathEmbedded Thumbnail { get; set; }


    [DefaultFileType(nameof(VideoFileType.Videos), nameof(VideoFileType))]
    public FilePathEmbedded? Video { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string ShortDescription { get; set; }

    public Lite<VideoCategoryEntity> Category { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Content { get; set; }

    public bool RestrictAccess { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<RoleEntity>> AllowedRoles { get; set; } = [];

    string? ITextWithImagesEntity.TextWithImages
    {
        get => Content;
        set => Content = value;
    }

    public int Order { get; set; }

    public TimeSpan? Duration { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Content) && !Content.HasText() && Video == null)
            return VideoMessage.ContentShouldHaveValueWhenVideoIsNull.NiceToString();

        if (pi.Name == nameof(Video) && Video == null && !Content.HasText())
            return VideoMessage.VideoShouldHaveValueWhenContentIsNull.NiceToString();

        if (pi.Name == nameof(AllowedRoles) && RestrictAccess && AllowedRoles.Count == 0)
            return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(pi.NiceName(),
                ReflectionTools.GetPropertyInfo((VideoEntity v) => v.RestrictAccess).NiceName());

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class VideoOperation
{
    public static readonly ExecuteSymbol<VideoEntity> Save;
    public static readonly DeleteSymbol<VideoEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class VideoCategoryEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class VideoCategoryOperation
{
    public static readonly ExecuteSymbol<VideoCategoryEntity> Save;
    public static readonly DeleteSymbol<VideoCategoryEntity> Delete;
}

[AutoInit]
public static class VideoFileType
{
    public static readonly FileTypeSymbol VideoThumbnails;
    public static readonly FileTypeSymbol Videos;
    public static readonly FileTypeSymbol InlineImages;
}

[EntityKind(EntityKind.System, EntityData.Transactional)]
public class VideoViewLogEntity : Entity
{
    public Lite<VideoEntity> Video { get; set; }

    public Lite<UserEntity> User { get; set; }

    public DateTime StartDate { get; private set; } = Clock.Now;

    public DateTime? EndDate { get; set; }

    static Expression<Func<VideoViewLogEntity, double?>> DurationExpression =
log => (double?)(log.EndDate - log.StartDate)!.Value.TotalMilliseconds;
    [ExpressionField("DurationExpression"), Unit("ms")]
    public double? Duration
    {
        get { return EndDate == null ? null : DurationExpression.Evaluate(this); }
    }

    public override string ToString()
    {
        return "{0} {1} {2:d}".FormatWith(Video, User, StartDate);
    }
}

public interface ITextWithImagesEntity : IEntity
{
    string? TextWithImages { get; set; }
}

[EntityKind(EntityKind.System, EntityData.Master)]
public class DocumentationImageEntity : Entity
{
    public DateTime CreationDate { get; set; } = Clock.Now;

    public Lite<VideoEntity> Target { get; set; }

    [DefaultFileType(nameof(VideoFileType.InlineImages), nameof(VideoFileType))]
    public FilePathEmbedded File { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => "{}");
}

public enum VideoMessage
{
    TrainingVideos,
    [Description("We have prepared a few videos highlighting the most important features of Agile 360. Check them out!")]
    WeHavePreparedAFewVideosHighlightingTheMostImportantFeaturesOfAgile360CheckThemOut,
    ContentShouldHaveValueWhenVideoIsNull,
    VideoShouldHaveValueWhenContentIsNull,
}
