using Signum.Alerts;
using Signum.Authorization;
using Signum.Files;
using Signum.Processes;
using Signum.Scheduler;

namespace Agile360.License;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class LicenseEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<LicenseIssuerEntity> Issuer { get; set; }

    public DateOnly OrderDate { get; set; }

    public DateOnly? ExpirationDate { get; set; }

    public DateOnly? RenewInvoiceDate { get; set; }

    [PreserveOrder, NoRepeatValidator, CountIsValidator(ComparisonType.GreaterThan, 0)]
    public MList<Lite<UserEntity>> PersonInCharge { get; set; } = new MList<Lite<UserEntity>>();

    [Ignore, QueryableProperty] //virtual Mlist
    public MList<LicenseProductEntity> Products { get; set; } = new MList<LicenseProductEntity>();

    public LicenseRenewType RenewType { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0), Unit("months")]
    public int? RenewIn { get; set; }

    public LicenseTypeEntity LicenseType { get; set; }

    [DefaultFileType(nameof(LicenseFileType.LicenseInvestFileType), nameof(LicenseFileType))]
    public FilePathEmbedded? InvestmentRequest { get; set; }

    [DefaultFileType(nameof(LicenseFileType.LicenseKeyFileType))]
    public FilePathEmbedded? LicenseKeyFile { get; set; }

    public string? LicenseKeyValue { get; set; }

    public Lite<PaymentModeEntity>? NextPaymentMode { get; set; }

    public bool IsPricePerUser { get; set; } = false;

    [DecimalsValidator, Unit("€")]
    public decimal? NextInvoicePrice { get; set; }

    public LicenseStatus Status { get; set; } = LicenseStatus.Active;

    public bool DoNotNotify { get; set; } = false;

    public OptionalLicenseDataEmbedded OptionalData { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name} ({LicenseType}) for {Issuer}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(NextPaymentMode) && NextPaymentMode == null && RenewType == LicenseRenewType.AutomaticRenew)
        {
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());
        }

        if (pi.Name == nameof(NextInvoicePrice) && NextInvoicePrice == null && RenewType == LicenseRenewType.AutomaticRenew)
        {
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());
        }

        if (pi.Name == nameof(RenewIn) && RenewIn == null && RenewType is LicenseRenewType.AutomaticRenew or LicenseRenewType.ManualRenew)
        {
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());
        }

        if(pi.Name == nameof(ExpirationDate))
        {
            return (pi, ExpirationDate).IsSetOnlyWhen(RenewType != LicenseRenewType.LifetimeLicense && RenewType != LicenseRenewType.LifetimeWithLimitMaintenance);
        }

        return base.PropertyValidation(pi);
    }

}

[AutoInit]
public static class LicenseFileType
{
    public static FileTypeSymbol LicenseInvestFileType;
    public static FileTypeSymbol LicenseKeyFileType;
}

[AutoInit]
public static class LicenseOperation
{
    public static readonly ExecuteSymbol<LicenseEntity> Save;
    public static readonly ExecuteSymbol<LicenseEntity> Deactivate;
    public static readonly ExecuteSymbol<LicenseEntity> Reactivate;
    public static readonly ExecuteSymbol<LicenseEntity> MarkAsAboutToExpire; //System
    public static readonly ExecuteSymbol<LicenseEntity> MarkAsExpired;       //System
    public static readonly ExecuteSymbol<LicenseEntity> AutomaticRenew;      //System
    public static readonly ExecuteSymbol<LicenseEntity> ManualRenew;
}

[AutoInit]
public static class LicenseTask
{
    public static SimpleTaskSymbol ExpireOrRenewLicenses;
}

[AutoInit]
public static class LicenseProcessAlgorithm
{
    public static readonly ProcessAlgorithmSymbol ExpireOrRenewLicenses;
}

public class OptionalLicenseDataEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100)]
    public string? AccountUser { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? AccountPassword { get; set; }

    [URLValidator(absolute: true), StringLengthValidator(Max= 300)]
    public string? Link { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Justification { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Requirement { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Comment { get; set; }

    public Lite<LicenseUseCaseEntity>? UseCase { get; set; }
}




public enum LicenseRenewType
{
    LifetimeLicense,
    LifetimeWithLimitMaintenance,
    AutomaticRenew,
    ManualRenew,
}

public enum LicenseStatus
{
    Active,
    AboutToExpire,
    Expired,
    Deactivated
}

public enum LicenseMessage
{
    CreateNewInvoice,

    [Description("Do you want to create a new invoice with the current expiration date as invoice date?")]
    DoYouWantToCreateANewInvoiceWithTheCurrentExpirationDateAsInvoiceDate,

    Invoices,

    Licensing,

    ThereIsCurrentlyNoInvestmentRequestToShow,

    PersonInCharge,

    InUsage,

    YouMustUploadAKeyFileOrAKeyValue,

    TheLicenseTypeCanBeUsedByAllUsers,
}



[AutoInit]
public static class LicenseAlert
{
    public static readonly AlertTypeSymbol LicenseCreated;
    public static readonly AlertTypeSymbol LicenseDeactivated;
    public static readonly AlertTypeSymbol LicenseReactivated;
    public static readonly AlertTypeSymbol LicenseAboutToExpire;
    public static readonly AlertTypeSymbol LicenseAboutToRenew;
    public static readonly AlertTypeSymbol LicenseExpired;
    public static readonly AlertTypeSymbol LicenseManuallyRenewed;
    public static readonly AlertTypeSymbol LicenseAutomaticallyRenewed;
    public static readonly AlertTypeSymbol RemovedUserFromLicense;
}

public enum LicenseAlertMessage
{
    [Description("License {0} was created")]
    License0WasCreated,

    [Description("License {0} was deactivated")]
    License0WasDeactivated,

    [Description("License {0} was reactivated")]
    License0WasReactivated,

    [Description("License {0} will expire on {1}")]
    License0WillExpireOn1,

    [Description("License {0} will be automatically renewed on {1}")]
    License0WillBeAutomaticallyRenewedOn1,

    [Description("License {0} has expired on {1}")]
    License0HasExpiredOn1,

    [Description("License {0} has been manually renewed")]
    License0HasBeenManuallyRenewed,

    [Description("License {0} has been automatically renewed")]
    License0HasBeeAutomaticallyRenewed,

    [Description("You have been removed from License {0}")]
    YouHaveBeenRemovedFromLicense0,
}
