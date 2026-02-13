using Meros.Project.Program;
using Signum.Authorization;

namespace Meros.Project;

[EntityKind(EntityKind.String, EntityData.Master)]
public class NotificationConfigEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public bool ReceiveNotifications { get; set; }

    [ImplementedBy(typeof(ProjectEntity), typeof(ProgramEntity))]
    public Lite<Entity> Target { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"ReceiveNotifications = {ReceiveNotifications}");
}

[AutoInit]
public static class NotificationConfigOperation
{
    public static readonly ExecuteSymbol<NotificationConfigEntity> Save;
    public static readonly DeleteSymbol<NotificationConfigEntity> Delete;
}

public enum NotificationConfigMessage
{
    Activated,
    Deactivated,
    Overriden,
}
