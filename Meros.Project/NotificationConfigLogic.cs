using Signum.Authorization;

namespace Meros.Project;

public static class NotificationConfigLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<NotificationConfigEntity>()
                .WithUniqueIndex(nc => new { nc.User, nc.Target })
                .WithSave(NotificationConfigOperation.Save)
                .WithDelete(NotificationConfigOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.ReceiveNotifications,
                    e.User,
                    e.Target,
                });
        }
    }

    public static HashSet<Lite<UserEntity>> UsersToNotify(this Lite<ProjectEntity> project)
    {
        using (AuthLogic.Disable())
        {
            var result = Database.Query<NotificationConfigEntity>().Where(a => a.Target.Is(project) && a.ReceiveNotifications == true).Select(a => a.User).ToHashSet();

            if (UserEntity.Current != null)
                result.Remove(UserEntity.Current);

            return result;
        }
    }

    public static int DeleteAllConfigs(Lite<Entity> target)
    {
        using (AuthLogic.Disable())
            return Database.Query<NotificationConfigEntity>().Where(a => a.Target.Is(target)).UnsafeDelete();
    }
}
