namespace Agile360.License;

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class LicenseIssuerEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [EMailValidator()]
    public string? Email { get; set; }

    [TelephoneValidator()]
    public string? Telefonnumber { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Address { get; set; }

    [URLValidator(absolute: true)]
    public string? Website { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class LicenseIssuerOperation
{
    public static readonly ExecuteSymbol<LicenseIssuerEntity> Save;
    public static readonly DeleteSymbol<LicenseIssuerEntity> Delete;
}
