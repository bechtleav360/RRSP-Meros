using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using System.ComponentModel.DataAnnotations;

namespace Meros.Project;

public class ProjectController : ControllerBase
{

    [HttpPost("api/notificationConfig")]
    public NotificationResult GetNotificationConfig([FromBody, Required] Lite<Entity> target)
    {
        {
            var config = Database.Query<NotificationConfigEntity>().Where(a => a.Target.Is(target) && a.User.Is(UserEntity.Current)).SingleOrDefault();

            if (config != null)
                return new NotificationResult { ReceiveNotifications = config.ReceiveNotifications, Overriden = true };
        }

        return new NotificationResult { ReceiveNotifications = false };
    }

    [HttpPost("api/changeNotificationConfig")]
    public void ChangeNotificationConfig([FromBody, Required]Lite<Entity> target)
    {
        var config = Database.Query<NotificationConfigEntity>().Where(a => a.Target.Is(target) && a.User.Is(UserEntity.Current)).SingleOrDefault();

        if (config == null)
        {
            new NotificationConfigEntity
            {
                User = UserEntity.Current,
                Target = target,
                ReceiveNotifications = true,
            }.Execute(NotificationConfigOperation.Save);
        }
        else
        {
            config.Delete(NotificationConfigOperation.Delete);
        }
    }

    [HttpPost("api/promt/validateProjectSecret")]
    public bool ValidateProjectSecret([FromBody, Required] ProjectSecret projectSecret)
    {
        var secret = projectSecret.project.InDB(p => p.EncryptedSecret);
        return secret != null && secret.Equals(projectSecret.secretKey);
    }

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

    public class NotificationResult
    {
        public bool Overriden;
        public bool ReceiveNotifications;
    }

    public class ProjectSecret
    {
        public Lite<ProjectEntity> project;
        public string secretKey;
    }
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
}
