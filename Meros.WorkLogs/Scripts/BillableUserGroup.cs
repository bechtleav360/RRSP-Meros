using Signum.Authorization;

namespace Meros.WorkLogs.Scripts;

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class BillableUserGroupEntity : Entity
{
    [StringLengthValidator(Max = 200)]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator, CountIsValidator(ComparisonType.GreaterThan, 0)]
    public MList<Lite<UserEntity>> Users { get; set; } = new MList<Lite<UserEntity>>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class BillableUserGroupOperation
{
    public static readonly ExecuteSymbol<BillableUserGroupEntity> Save;
    public static readonly DeleteSymbol<BillableUserGroupEntity> Delete;
}
