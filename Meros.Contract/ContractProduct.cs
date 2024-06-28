using Signum.Authorization;

namespace Meros.Contract;

[EntityKind(EntityKind.Part, EntityData.Transactional)]
public class ContractProductEntity : Entity
{
    [NotNullValidator(Disabled = true)]
    public Lite<ContractEntity> Contract { get; set; }

    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string ProductName { get; set; }

    public ProductType ProductType { get; set; }    

    public ProductVersion? ProductVersion { get; set; }

    public AccessType? AccessType { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 0)]
    public int QuantityOfProducts { get; set; }

    [DecimalsValidator, Unit("€")]
    public decimal TotalAmount { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProductActivationEntity>> ProductActivations { get; set; } = new MList<Lite<ProductActivationEntity>>();

    public ProductPhysicalPlaceEmbedded? PhysicalPlace { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => ProductName);

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(ProductVersion) && ProductType == ProductType.Publication && !ProductVersion.HasValue)
            return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(pi.Name, ProductType.Publication.NiceToString());

        return base.PropertyValidation(pi);

    }
}

    [AutoInit]
public static class ContractProductOperation
{
    public static readonly ExecuteSymbol<ContractProductEntity> Save;
    public static readonly DeleteSymbol<ContractProductEntity> Delete;
}

public enum ProductType
{
    [Description("Software / Digital Product")]
    SoftwareDigitalProduct,
    Publication,
}

public enum ProductVersion
{
    Physical,
    Digital,
    PhysicalAndDigital,
}

public enum AccessType
{
    [Description("Use of login information (user name and / or password)")]
    LoginInformation,
    [Description("Single sign-on (SSO)")]
    SSO,
    [Description("Access via a unique activation key or license code")]
    ActivationKey,
    [Description("Access via a physical device (e.g. USB dongle)")]
    PhysicalDevice,
    [Description("Access via email verification or token authentication")]
    EmailOrToken,
    [Description("Access via an API key or token for developers")]
    API,
    [Description("Access via a digital certificate or token provided by the service provider")]
    CertificateOrToken,
}

public enum ContractProductMessage
{
    Users,
    Data,
    ProductActivation,
}

public class ProductPhysicalPlaceEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100)]
    public string? Street { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? PostalCode { get; set; }

    [StringLengthValidator(Max = 10)]
    public string? HouseNumber { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Place { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> Users { get; set; } = new MList<Lite<UserEntity>>();
}
