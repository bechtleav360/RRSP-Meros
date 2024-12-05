using System.ComponentModel.DataAnnotations;

namespace Meros.Contract;

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class ProductIssuerEntity : Entity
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

    public Currency Currency { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProductIssuerOperation
{
    public static readonly ExecuteSymbol<ProductIssuerEntity> Save;
    public static readonly DeleteSymbol<ProductIssuerEntity> Delete;
}

public enum Currency
{
    EUR,
    USD,
}
