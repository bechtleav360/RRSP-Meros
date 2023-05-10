using Signum.Files;
using Signum.Authorization;



namespace Agile360.Videos;

public static class VideoLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<VideoEntity>()
                .WithSave(VideoOperation.Save)
                .WithDelete(VideoOperation.Delete)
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

            FileTypeLogic.Register(VideoFileType.Videos, Starter.GetFileTypeAlgorithm(c => c.VideosFolder));
            FileTypeLogic.Register(VideoFileType.VideoThumbnails, Starter.GetFileTypeAlgorithm(c => c.VideoThumbnailsFolder));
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
}
