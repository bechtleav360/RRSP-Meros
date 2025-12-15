using Meros.Project.Orders;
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

    [HttpPost("api/promt/validateProjectSecret")]
    public bool ValidateProjectSecret([FromBody, Required] ProjectSecret projectSecret)
    {
        var secret = projectSecret.project.InDB(p => p.EncryptedSecret);
        return secret != null && secret.Equals(projectSecret.secretKey);
    }

    [HttpGet("api/promt/getStakeholderEmailRecipients/{domainKey}")]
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

    [HttpGet("api/promt/accessLevelHelp")]
    public Dictionary<string, DomainRolePropertyHelp> AccessLevelHelp()
    {
        var typesByProperty = DomainRoleLogic.GetAffectedTypesByProperty();

        var standarUser = Database.Query<UserEntity>()
            .GroupBy(a => a.Role).Where(g => g.Key.Entity.MergeStrategy == MergeStrategy.Union)
            .OrderByDescending(a => a.Count()).Select(a => a.Key)
            .FirstEx();

        var accessToTypeCondition = new Dictionary<AccessLevel, TypeConditionSymbol?>
        {
            { AccessLevel.Admin , DomainCondition.Domain_Admin },
            { AccessLevel.Write , DomainCondition.Domain_Write },
            { AccessLevel.Read , DomainCondition.Domain_Read },
            { AccessLevel.None , null },
        };

        var affectedTypes = typesByProperty.Values.SelectMany(a => a).ToHashSet();

        var typesDic = TypeAuthLogic.GetTypeRules(standarUser).Rules
            .Where(a => affectedTypes.Contains(TypeLogic.ToType(a.Resource)))
            .ToDictionary(a => TypeLogic.ToType(a.Resource), a =>
                    accessToTypeCondition.ToDictionary(kvp => kvp.Key, kvp => kvp.Value == null ? a.Allowed.Fallback.GetUI() : a.Allowed.ConditionRules.LastOrDefault(a => a.TypeConditions.Only().Is(kvp.Value))?.Allowed.GetUI() ?? a.Allowed.Fallback.GetUI())
            );

        return PropertyRoute.GenerateRoutes(typeof(DomainRoleEntity))
            .Where(pr => pr.Type == typeof(AccessLevel))
            .Select(or => new DomainRolePropertyHelp
            {
                PropertyRoute = or.ToString(),
                Types = typesByProperty.TryGetC(or).EmptyIfNull()
                .Select(t => new DomainRoleTypeHelp
                {
                    CleanName = Reflector.CleanTypeName(t),
                    NiceName = t.NiceName(),
                    AccessMapping = typesDic.TryGetC(t) ?? new Dictionary<AccessLevel, TypeAllowedBasic>()
                })
                .ToDictionary(a => a.CleanName)
            }).ToDictionary(a => a.PropertyRoute);
    }
}


public class DomainRolePropertyHelp
{
    public string PropertyRoute;
    public Dictionary<string /*typeName*/, DomainRoleTypeHelp> Types;
}


public class DomainRoleTypeHelp
{
    public string CleanName;
    public string NiceName;
    public Dictionary<AccessLevel, TypeAllowedBasic> AccessMapping;
}
