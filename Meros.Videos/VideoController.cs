using Microsoft.AspNetCore.Mvc;
using Signum.API.Filters;
using Signum.Authorization;
using Signum.Files;
using System.ComponentModel.DataAnnotations;
using System.IO;

namespace Meros.Videos;

public class VideoController : ControllerBase
{
    [HttpGet("api/videos/all")]
    public List<VideoEntity> GetAllVideos()
    {
        var videoList = Database.Query<VideoEntity>().ToList();

        return videoList;
    }

    [HttpGet("api/videos/{categoryId}")]
    public List<VideoEntity> GetVideosInCategory(int categoryId)
    {
        var videoList = Database.Query<VideoEntity>().Where(v => v.Category.Id == categoryId).ToList();

        return videoList;
    }

    [HttpGet("api/videoviewlog")]
    public List<Lite<VideoEntity>> GetVideoViewLogsByUser()
    {

        var logs = Database.Query<VideoViewLogEntity>()
            .Where(vl => vl.User.Is(UserEntity.Current))
            .Select(vl => vl.Video)
            .ToList();

        return logs;
    }

    [HttpGet("api/video/{videoId}"), SignumAllowAnonymous]
    public FileStreamResult? GetVideo(int videoId)
    {
        using (AuthLogic.Disable())
        {
            var video = Database.Retrieve<VideoEntity>(videoId);
            if (video.Video == null)
                return null;
            return GetFileStreamResult(video.Video.OpenRead(), video.Video.FileName, !video.Video.FileName.ToLower().EndsWith("pdf"));
        }
    }

    [HttpGet("api/videothumbnail/{videoId}"), SignumAllowAnonymous]
    public FileStreamResult GetVideoThumbnail(int videoId)
    {
        using (AuthLogic.Disable())
        {
            var video = Database.Retrieve<VideoEntity>(videoId);

            return GetFileStreamResult(video.Thumbnail.OpenRead(), video.Thumbnail.FileName);
        }
    }

    [HttpPost("api/videoviewlog/start")]
    public void SetVideoStarted([FromBody, Required] Lite<VideoEntity> video)
    {
        VideoLogic.VideoStarted(video);
    }

    [HttpPost("api/videoviewlog/watched")]
    public void SetVideoWatched([FromBody, Required] Lite<VideoEntity> video)
    {
        VideoLogic.VideoWatched(video);
    }



    public static FileStreamResult GetFileStreamResult(Stream stream, string fileName, bool forDownload = true)
    {
        var mime = MimeMapping.GetMimeType(fileName);
        return new FileStreamResult(stream, mime)
        {
            FileDownloadName = forDownload ? Path.GetFileName(fileName) : null
        };
    }
}
