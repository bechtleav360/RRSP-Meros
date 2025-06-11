using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;
using static HierarchyIdString;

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

    public string? Website { get; set; }

    public Currency Currency { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Website) && Website != null)
        {
            Regex AbsoluteUrlRegexWithHTTP = new Regex(
            "^(((http|https)://)"
            + @"([0-9a-z_!~*'()-]+\.)*" // tertiary domain(s)- www.
            + @"([0-9a-z][0-9a-z-]{0,61})?[0-9a-z]" // second level domain
            + @"(\.[a-z]{2,6})?)" // first level domain- .com or .museum
            + "(:[0-9]{1,4})?" // port number- :80
            + "[/0-9a-z_!~*'().;?:@&=+$,%#-|]+$", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
            Regex AbsoluteUrlRegexWithoutHTTPS = new Regex(
            @"^(www\.)([0-9a-z_!~*'()-]+\.)*"
            + @"([0-9a-z][0-9a-z-]{0,61})?[0-9a-z]"
            + @"(\.[a-z]{2,6})?"
            + "(:[0-9]{1,4})?"
            + "[/0-9a-z_!~*'().;?:@&=+$,%#-|]+$", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

            var matchHTTP = AbsoluteUrlRegexWithHTTP.Match(Website);
            var matchWithout = AbsoluteUrlRegexWithoutHTTPS.Match(Website);

            if (!matchHTTP.Success && !matchWithout.Success)
                return ValidationMessage._0HasAnInvalidFormat.NiceToString(pi.NiceName()) + ". " + ProductIssuerMessage.HTTPFormat.NiceToString();
        }

        return base.PropertyValidation(pi);
    }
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

public enum ProductIssuerMessage
{
    [Description("Valid Formats will start with http:// , https:// or www.")]
    HTTPFormat,
}
