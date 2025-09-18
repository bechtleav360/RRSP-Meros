using Meros.Project.Orders;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using System.ComponentModel.DataAnnotations;

namespace Meros.Project;

public class ProjectController : ControllerBase
{
    [HttpPost("api/getParent")]
    public Lite<IDomainEntity>? GetParent([FromBody, Required] Lite<IDomainEntity> domain)
    {
        return domain.GetParent();
    }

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

    [HttpGet("api/promt/getStakeholderEmailRecipients/{projectId}")]
    public StakeholderEmailRecipientsModel GetStakeholderEmailRecipients(int projectId)
    {
        var project = Lite.Create<ProjectEntity>(projectId);
        var model = new StakeholderEmailRecipientsModel();
        using (AuthLogic.Disable())
        {
            model.Stakeholders = ProjectLogic.EmailRecepients(project).ToMList();
            return model;
        }
    }

    [HttpGet("api/promt/getOrderProjectStakeholderEmailRecipients/{orderProjectId}")]
    public StakeholderEmailRecipientsModel GetOrderProjectStakeholderEmailRecipients(int orderProjectId)
    {
        var orderProject = Lite.Create<OrderProjectEntity>(orderProjectId).Retrieve();
        var model = new StakeholderEmailRecipientsModel();
        using (AuthLogic.Disable())
        {
            var list = new List<ProjectEmailRecipientEmbedded>();
            foreach (var project in orderProject.Projects)
                list.AddRange(ProjectLogic.EmailRecepients(project));
            
            model.Stakeholders = list.Distinct(l => l.Email).ToMList();
            return model;
        }
    }

    static object lockKey = new object();

    [HttpGet("api/promt/propertyRoute")]
    public PropertyRouteEntity? GetPropertyRoute(string typeName, string propertyPath)
    {
        var pr = PropertyRoute.Parse(TypeLogic.GetType(typeName), propertyPath);

        lock (lockKey)
        {
            var prEntity = pr.ToPropertyRouteEntity();

            if (prEntity.IsNew)
                prEntity.Save();

            return prEntity;
        }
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
