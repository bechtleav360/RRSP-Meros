namespace Agile360.License;

[EntityKind(EntityKind.String, EntityData.Master, IsLowPopulation = true)]
public class PaymentModeEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Designation { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Designation);

}
[AutoInit]
public static class PaymentModeOperation
{
    public static readonly ExecuteSymbol<PaymentModeEntity> Save;
    public static readonly DeleteSymbol<PaymentModeEntity> Delete;
}
