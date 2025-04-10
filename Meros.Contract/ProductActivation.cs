using Signum.Authorization;

namespace Meros.Contract;

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class ProductActivationEntity : Entity
{
    public string? Key { get; set; }

    [PreserveOrder, NoRepeatValidator, CountIsValidator(ComparisonType.GreaterThan, 0)]
    public MList<Lite<UserEntity>>? Users { get; set; } = new MList<Lite<UserEntity>>();

    public Lite<ContractProductEntity> Product { get; set; }

}

[AutoInit]
public static class ProductActivationOperation
{
    public static readonly ExecuteSymbol<ProductActivationEntity> Save;
    public static readonly DeleteSymbol<ProductActivationEntity> Delete;
}
