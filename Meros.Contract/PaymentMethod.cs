namespace Meros.Contract;

[EntityKind(EntityKind.String, EntityData.Master, IsLowPopulation = true)]
public class PaymentMethodEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Designation { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Designation);

}
[AutoInit]
public static class PaymentMethodOperation
{
    public static readonly ExecuteSymbol<PaymentMethodEntity> Save;
    public static readonly DeleteSymbol<PaymentMethodEntity> Delete;
}
