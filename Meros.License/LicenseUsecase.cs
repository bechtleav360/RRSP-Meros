namespace Agile360.License;

[EntityKind(EntityKind.String, EntityData.Master)]
public class LicenseUseCaseEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Designation { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Designation);

}
[AutoInit]
public static class LicenseUsecaseOperation
{
    public static readonly ExecuteSymbol<LicenseUseCaseEntity> Save;
    public static readonly DeleteSymbol<LicenseUseCaseEntity> Delete;
}
