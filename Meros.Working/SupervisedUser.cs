using Signum.Authorization;

namespace Meros.Working;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class SupervisedUserEntity : Entity
{
    public Lite<UserEntity> Supervisor { get; set; }
    public Lite<UserEntity> User { get; set; }
}

[AutoInit]
public static class SupervisedUserOperation
{
    public static readonly ExecuteSymbol<SupervisedUserEntity> Save;
    public static readonly DeleteSymbol<SupervisedUserEntity> Delete;
}
