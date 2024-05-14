using Signum.Authorization;

namespace Meros.Contract;

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class ProductActivationEntity : Entity
{
    [EMailValidator()]
    public string Key { get; set; }

    [PreserveOrder, NoRepeatValidator, CountIsValidator(ComparisonType.GreaterThan, 0)]
    public MList<Lite<UserEntity>> PersonInCharge { get; set; } = new MList<Lite<UserEntity>>();

}

[AutoInit]
public static class ProductActivationOperation
{
    public static readonly ExecuteSymbol<ProductActivationEntity> Save;
    public static readonly DeleteSymbol<ProductActivationEntity> Delete;
}
