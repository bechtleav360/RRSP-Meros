using Meros.Project.Orders;
using Meros.Project.Portfolio;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Entities.Reflection;
using System.ComponentModel.DataAnnotations;
using System.Threading;

namespace Meros.Project;

public class ProjectController : ControllerBase
{
    [HttpPost("api/getParent")]
    public Lite<IDomainEntity>? GetParent([FromBody, Required] Lite<IDomainEntity> domain)
    {
        return domain.Parent();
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

    [HttpPost("api/domains/validateProjectSecret")]
    public bool ValidateProjectSecret([FromBody, Required] ProjectSecret projectSecret)
    {
        var secret = projectSecret.project.InDB(p => p.EncryptedSecret);
        return secret != null && secret.Equals(projectSecret.secretKey);
    }

    [HttpGet("api/domains/stakeholderEmailRecipients/{domainKey}")]
    public StakeholderEmailRecipientsModel GetStakeholderEmailRecipients(string domainKey)
    {
        var project = Lite.Parse<ProjectEntity>(domainKey);
        var model = new StakeholderEmailRecipientsModel();
        using (AuthLogic.Disable())
        {
            model.Stakeholders = ProjectLogic.EmailRecepients(project).ToMList();
            return model;
        }
    }

    static Lock lockKey = new ();

    [HttpGet("api/domains/propertyRoute")]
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

    [HttpGet("api/domains/typesAndAccess")]
    public Dictionary<string, TypeAccessLevel> GetTypesAndAccess(string roleId, DomainLevel domainLevel)
    {        
        return DomainRoleLogic.GetAccessLevels(Lite.Create<RoleEntity>( PrimaryKey.Parse(roleId, typeof(RoleEntity))), domainLevel)
            .Where(d => d.Value.Count > 0)
            .ToDictionary(t => t.Key.Name, t => new TypeAccessLevel { TypeEntity = t.Key.ToTypeEntity(), AccessLevels = t.Value });
    }

    [HttpGet("api/domains/moduleNames")]
    public Dictionary<string, string> GetModuleNames()
    {
        return DomainRoleLogic.NamespaceNiceToString.SelectDictionary(ns => ns, niceName => niceName());
    }

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

    public class TypeAccessLevel
    {
        public TypeEntity TypeEntity;
        public List<AccessLevel> AccessLevels;
    }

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
