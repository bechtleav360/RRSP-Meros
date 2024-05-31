namespace Meros.Contract;

[EntityKind(EntityKind.String, EntityData.Master)]
public class ContractUseCaseEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Designation { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Designation);

}
[AutoInit]
public static class ContractUseCaseOperation
{
    public static readonly ExecuteSymbol<ContractUseCaseEntity> Save;
    public static readonly DeleteSymbol<ContractUseCaseEntity> Delete;
}
