using Meros.Project;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Files;
using Signum.Processes;
using Signum.Scheduler;

namespace Meros.Contract;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ContractEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 150)]
    public string Contractname { get; set; }

    public Lite<ProductIssuerEntity> Issuer { get; set; }

    public Lite<ProductIssuerEntity> ContractPartner { get; set; }

    public DateOnly OrderDate { get; set; }

    public DateOnly StartDate { get; set; }

    public bool PurchaseDateEqualsStartDate { get; set; }

    public ContractType ContractType { get; set; }

    public RenewType RenewType { get; set; }

    public PaymentType? PaymentType { get; set; }

    public int? PaymentInterval { get; set; }

    public int TerminationPeriod { get; set; }

    [PreserveOrder, NoRepeatValidator, CountIsValidator(ComparisonType.GreaterThan, 0)]
    public MList<Lite<UserEntity>> PersonInCharge { get; set; } = new MList<Lite<UserEntity>>();

    [PreserveOrder, NoRepeatValidator, CountIsValidator(ComparisonType.GreaterThan, 0)]
    public MList<Lite<ProjectEntity>> Projects { get; set; } = new MList<Lite<ProjectEntity>>();

    [DecimalsValidator, Unit("€")] 
    public decimal Sum { get; set; }

    public string? InvoiceURL { get; set; }

    public bool NotificationOnStatusChange { get; set; }

    public ContractStatus Status { get; set; } = ContractStatus.Active;

    [DefaultFileType(nameof(ContractFileType.ContractAttachmentFileType), nameof(ContractFileType))]
    public MList<FilePathEmbedded> Documents { get; set; } = new MList<FilePathEmbedded>();

    [Ignore, QueryableProperty] //virtual Mlist
    public MList<ContractProductEntity> Products { get; set; } = new MList<ContractProductEntity>();

    public OptionalProductDataEmbedded OptionalData { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Contractname} ({RenewType}) for {Issuer}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        return base.PropertyValidation(pi);
    }

}

[AutoInit]
public static class ContractFileType
{
    public static FileTypeSymbol ContractAttachmentFileType;
}

[AutoInit]
public static class ContractOperation
{
    public static readonly ExecuteSymbol<ContractEntity> Save;
    public static readonly ExecuteSymbol<ContractEntity> Deactivate;
    public static readonly ExecuteSymbol<ContractEntity> Reactivate;
    public static readonly ExecuteSymbol<ContractEntity> MarkAsAboutToExpire; //System
    public static readonly ExecuteSymbol<ContractEntity> MarkAsExpired;       //System
    public static readonly ExecuteSymbol<ContractEntity> AutomaticRenew;      //System
    public static readonly ExecuteSymbol<ContractEntity> ManualRenew;
    public static readonly DeleteSymbol<ContractEntity> Delete;
}

[AutoInit]
public static class ContractTask
{
    public static SimpleTaskSymbol ExpireOrRenewContract;
}

[AutoInit]
public static class ContractProcessAlgorithm
{
    public static readonly ProcessAlgorithmSymbol ExpireOrRenewContract;
}

public class OptionalProductDataEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100)]
    public string? AccountAdmin { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? AccountPassword { get; set; }

    public Lite<ContractUseCaseEntity>? UseCase { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Requirement { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Justification { get; set; }

    [URLValidator(absolute: true), StringLengthValidator(Max= 300)]
    public string? Link { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Comment { get; set; } 
    
    [StringLengthValidator(MultiLine = true)]
    public string? InformationOnOrderingProcess { get; set; } 
    
    [StringLengthValidator(MultiLine = true)]
    public string? CancellationProcessDescription { get; set; }
}


public enum ContractType
{
    Subscription,
    VolumeLicensing,
    OneTimePurchase,
    PayPerUse,
    PerpetualLicense,
    PerpetualLicenseWithMaintenance,
}

public enum RenewType
{
    AutomaticRenew,
    ManualRenew,
}

public enum PaymentType
{
    Monthly,
    [Description("6 Months")]
    SixMonths,
    [Description("12 Months")]
    TwelveMonths,
}

public enum ContractStatus
{
    Active,
    AboutToExpire,
    Expired,
    Deactivated
}

public enum ContractMessage
{
    PersonInCharge,
    ExpirationDate,
}



[AutoInit]
public static class ContractAlert
{
    public static readonly AlertTypeSymbol ContractCreated;
    public static readonly AlertTypeSymbol ContractDeactivated;
    public static readonly AlertTypeSymbol ContractReactivated;
    public static readonly AlertTypeSymbol ContractAboutToExpire;
    public static readonly AlertTypeSymbol ContractAboutToRenew;
    public static readonly AlertTypeSymbol ContractExpired;
    public static readonly AlertTypeSymbol ContractManuallyRenewed;
    public static readonly AlertTypeSymbol ContractAutomaticallyRenewed;
    public static readonly AlertTypeSymbol RemovedUserFromContract;
}

public enum ContractAlertMessage
{
    
}
