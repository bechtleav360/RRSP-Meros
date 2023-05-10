namespace Agile360.License;

[EntityKind(EntityKind.Shared, EntityData.Transactional)]
public class LicenseInvoiceEntity : Entity
{
    public Lite<LicenseEntity> License { get; set; }

    public DateOnly InvoiceDate { get; set; }

    public Lite<PaymentModeEntity> PaymentMode { get; set; }

    [DecimalsValidator, Unit("€"), NotNullValidator]
    public decimal? InvoicePrice { get; set; }

    public LicenseInvoiceStatus Status { get; set; } = LicenseInvoiceStatus.Validated;

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{InvoiceDate.ToShortDateString()}");

}
[AutoInit]
public static class LicenseInvoiceOperation
{
    public static readonly ConstructSymbol<LicenseInvoiceEntity>.From<LicenseEntity> CreateInvoiceFromLicense;
    public static readonly ExecuteSymbol<LicenseInvoiceEntity> Save;
    public static readonly DeleteSymbol<LicenseInvoiceEntity> Delete;
    public static readonly ExecuteSymbol<LicenseInvoiceEntity> Validate;
    public static readonly ExecuteSymbol<LicenseInvoiceEntity> BackToDraft;
}


public enum LicenseInvoiceStatus
{
    Validated,
    Draft,
}
