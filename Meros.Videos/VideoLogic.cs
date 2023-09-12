using Signum.Files;
using Signum.Authorization;

namespace Meros.Videos;

public static class VideoLogic
{
    public static void Start(SchemaBuilder sb, 
        IFileTypeAlgorithm videosFolder, 
        IFileTypeAlgorithm videoThumbnailsFolder,
        IFileTypeAlgorithm videoInlineImages)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<VideoEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.ShortDescription,
                    e.Thumbnail,
                    e.Category,
                });

            sb.Include<VideoCategoryEntity>()
                .WithSave(VideoCategoryOperation.Save)
                .WithDelete(VideoCategoryOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                });

            sb.Include<VideoViewLogEntity>()
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Video,
                  e.User,
                  e.StartDate,
                  e.EndDate,
                  e.Duration
              });

            sb.Include<DocumentationImageEntity>()
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.CreationDate,
                      e.Target,
                      e.File
                  });

            FileTypeLogic.Register(VideoFileType.Videos, videosFolder);
            FileTypeLogic.Register(VideoFileType.VideoThumbnails, videoThumbnailsFolder);
            FileTypeLogic.Register(VideoFileType.InlineImages, videoInlineImages);
                        
            VideoGraph.Register();
        }
    }


    public static void VideoStarted(Lite<VideoEntity> video)
    {
        if (Database.Query<VideoViewLogEntity>().Where(vl => vl.User.Is(UserEntity.Current) && vl.Video.Is(video)).Count() == 0)
        {
            new VideoViewLogEntity()
            {
                User = UserEntity.Current,
                Video = video,
            }.Save();
        }
    }

    public static void VideoWatched(Lite<VideoEntity> video)
    {
        var videoWatched = Database.Query<VideoViewLogEntity>().Where(vl => vl.User.Is(UserEntity.Current) && vl.Video.Is(video)).SingleEx();

        videoWatched.EndDate = Clock.Now;

        videoWatched.Save();
    }

    public class VideoGraph : Graph<VideoEntity>
    {
        public static void Register()
        {
            new Execute(VideoOperation.Save)
            {              
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    TextWithImagesSynchronizer.SynchronizeInlineImages(e,
                        (e, file) => new DocumentationImageEntity { Target = e, File = file },
                        img => img.Target.Is(e),
                        img => img.File, VideoFileType.InlineImages);
                },
            }.Register();

            new Delete(VideoOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
