namespace Agile360.License;

[EntityKind(EntityKind.String, EntityData.Master)]
public class LicenseTypeEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Designation { get; set; }

    public bool HasMultipleKeys { get; set; }

    public bool IsForAllUsers { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Designation);

}
[AutoInit]
public static class LicenseTypeOperation
{
    public static readonly ExecuteSymbol<LicenseTypeEntity> Save;
    public static readonly DeleteSymbol<LicenseTypeEntity> Delete;
}
