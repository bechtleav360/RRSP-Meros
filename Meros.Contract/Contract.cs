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

    public Lite<ProductIssuerEntity>? Issuer { get; set; }

    public Lite<ProductIssuerEntity>? ContractPartner { get; set; }

    public DateOnly? OrderDate { get; set; }

    public DateOnly? StartDate { get; set; }

    public bool PurchaseDateEqualsStartDate { get; set; }

    public bool IssuerEqualsContractPartner { get; set; }

    public ContractType? ContractType { get; set; }

    public RenewType? RenewType { get; set; }

    public PaymentMethodEntity? PaymentMethod { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? AlternativePaymentMethod { get; set; }

    [Unit("Months"), NumberBetweenValidator(1, 100)]
    public int? PaymentInterval { get; set; }

    [NumberBetweenValidator(0, 100)]
    public int? TerminationPeriod { get; set; }
    public TerminationPeriodUnit TerminationPeriodUnit {  get; set; }

    [Unit("Months"), NumberBetweenValidator(1, 100)]
    public int? RunTime { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> PersonInCharge { get; set; } = new MList<Lite<UserEntity>>();

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectEntity>> Projects { get; set; } = new MList<Lite<ProjectEntity>>();

    [DecimalsValidator]
    public decimal? Sum { get; set; }

    public string? InvoiceURL { get; set; }

    public bool NotificationOnStatusChange { get; set; }
    public bool NotificationViaEmail { get; set; }

    public ContractStatus Status { get; set; } = ContractStatus.Draft;

    [Ignore, QueryableProperty] //virtual Mlist
    public MList<ContractDocumentEntity> Documents { get; set; } = new MList<ContractDocumentEntity>();

    [Ignore, QueryableProperty] //virtual Mlist
    public MList<ContractProductEntity> Products { get; set; } = new MList<ContractProductEntity>();

    public OptionalProductDataEmbedded OptionalData { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => !IsNew ? $"[{Status}] {Contractname}" : "");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (Status != ContractStatus.Draft)
        {
            if (pi.Name == nameof(ContractType) && ContractType == null)
                return ValidationMessage._0IsNecessary.NiceToString(pi.NiceName());

            if (pi.Name == nameof(PaymentInterval) && PaymentInterval == null && (ContractType == Meros.Contract.ContractType.Subscription || ContractType == Meros.Contract.ContractType.VolumeLicensing) && Status != ContractStatus.Draft)
                return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(pi.NiceName(), $"{Meros.Contract.ContractType.Subscription.NiceToString()},{Meros.Contract.ContractType.VolumeLicensing.NiceToString()}");

            if (pi.Name == nameof(RenewType) && RenewType == null && (ContractType == Meros.Contract.ContractType.Subscription || ContractType == Meros.Contract.ContractType.VolumeLicensing) && Status != ContractStatus.Draft)
                return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(pi.NiceName(), $"{Meros.Contract.ContractType.Subscription.NiceToString()},{Meros.Contract.ContractType.VolumeLicensing.NiceToString()}");

            if (pi.Name == nameof(PaymentMethod) && (PaymentMethod == null && AlternativePaymentMethod == null) && (ContractType == Meros.Contract.ContractType.Subscription || ContractType == Meros.Contract.ContractType.VolumeLicensing) && Status != ContractStatus.Draft)
                return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(pi.NiceName() + "/" + ContractEntity.NicePropertyName((ContractEntity c) => c.AlternativePaymentMethod), $"{Meros.Contract.ContractType.Subscription.NiceToString()},{Meros.Contract.ContractType.VolumeLicensing.NiceToString()}");

            if (pi.Name == nameof(TerminationPeriod) && TerminationPeriod == null && (ContractType == Meros.Contract.ContractType.Subscription || ContractType == Meros.Contract.ContractType.VolumeLicensing) && Status != ContractStatus.Draft)
                return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(pi.NiceName(), $"{Meros.Contract.ContractType.Subscription.NiceToString()},{Meros.Contract.ContractType.VolumeLicensing.NiceToString()}");

            if (pi.Name == nameof(RunTime) && RunTime == null && (ContractType == Meros.Contract.ContractType.Subscription || ContractType == Meros.Contract.ContractType.VolumeLicensing) && Status != ContractStatus.Draft)
                return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(pi.NiceName(), $"{Meros.Contract.ContractType.Subscription.NiceToString()},{Meros.Contract.ContractType.VolumeLicensing.NiceToString()}");

            if (pi.Name == nameof(RunTime) && RunTime != null)
            {
                if (TerminationPeriod > RunTime)
                    return ValidationMessage._0ShouldBeLessThan1.NiceToString(NicePropertyName(() => TerminationPeriod), NicePropertyName(() => RunTime));

                if (PaymentInterval > RunTime)
                    return ValidationMessage._0ShouldBeLessThan1.NiceToString(NicePropertyName(() => PaymentInterval), NicePropertyName(() => RunTime));
            }
        }

        if(Status != ContractStatus.Draft && (
            (pi.Name == nameof(Issuer) && Issuer == null) || 
            (pi.Name == nameof(ContractPartner) && ContractPartner == null) || 
            (pi.Name == nameof(OrderDate) && OrderDate == null) || 
            (pi.Name == nameof(ContractType) && ContractType == null) || 
            (pi.Name == nameof(Sum) && Sum == null)))
                return ValidationMessage._0IsNecessaryOnState1.NiceToString(NicePropertyName(() => PaymentInterval), ContractStatus.Draft.NiceToString());

        if(Status != ContractStatus.Draft && (
            (pi.Name == nameof(PersonInCharge) && PersonInCharge.Count < 1) || 
            (pi.Name == nameof(Projects) && Projects.Count < 1)))
                return ValidationMessage.TheNumberOfElementsOf0HasToBe12.NiceToString(pi.NiceName(), ComparisonType.GreaterThan.NiceToString(), 0);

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
    public static readonly ConstructSymbol<ContractEntity>.Simple Create;
    public static readonly ExecuteSymbol<ContractEntity> Save;
    public static readonly ExecuteSymbol<ContractEntity> Draft;
    public static readonly ExecuteSymbol<ContractEntity> Activate;
    public static readonly ExecuteSymbol<ContractEntity> Deactivate;
    public static readonly ExecuteSymbol<ContractEntity> Reactivate;
    public static readonly ExecuteSymbol<ContractEntity> MarkAsAboutToExpire; //System
    public static readonly ExecuteSymbol<ContractEntity> MarkAsExpired;       //System
    public static readonly ExecuteSymbol<ContractEntity> AutomaticRenew;      //System
    public static readonly ExecuteSymbol<ContractEntity> ManualRenew;
    public static readonly DeleteSymbol<ContractEntity> Delete;
    public static readonly ConstructSymbol<ContractEntity>.From<ContractEntity> Duplicate;
}

[AutoInit]
public static class ContractTask
{
    public static SimpleTaskSymbol ContractStatusReminder;
    public static SimpleTaskSymbol ContractAutomaticRenew;
}

[AutoInit]
public static class ContractProcessAlgorithm
{
    public static readonly ProcessAlgorithmSymbol ContractStatusReminder;
    public static readonly ProcessAlgorithmSymbol ContractAutomaticRenew;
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

    [URLValidator(absolute: true), StringLengthValidator(Max = 300)]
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

public enum TerminationPeriodUnit
{
    Day,
    Week,
    Month,
    Year,
}

public enum ContractStatus
{
    Active,
    AboutToExpire,
    Expired,
    Deactivated,
    Draft
}

public enum ContractMessage
{
    PersonInCharge,
    Users,
    ExpirationDate,
    Data,
    OptionalData,
    Documents,
    [Description("Contract can't expire because there is no Payment-Interval")]
    ContractCantExpireBecauseThereIsNoPaymentInterval,
    [Description("The contract must be terminated by {0} at the latest")]
    TheContractMustBeTerminatedBy0AtTheLatest,
    ManualRenew,
    [Description("Have you changed the Orderdate after the Manual Renew ?")]
    HaveYouChangedTheOrderDateAfterTheManualRenew,
    [Description("Unexpected ExpirationDate : {0}")]
    UnexpectedExpirationDate0,
    [Description("Please save before accessing {0}")]
    PleaseSaveFirstBeforeAccessing0,
    [Description("Expiration date {0} is older than start date {1}")]
    ExpirationDate0IsOlderThanStartDate1,
    [Description("Expiration date {0} cannot be in the past")]
    ExpirationDate0CannotBeInThePast,
    ThereIsCurrentlyNoDocumentToShow,
    [Description("{0} for {1}")]
    Contract0ForIssuer1,
    [Description("Last updated by {0}")]
    LastUpdatedBy0,
    LastUpdateFrom,
    [Description("Unexpected Contract in status 'Draft' : {0}")]
    UnexpectedContractInDraft0,
    NoUsers,
    SaveAsDraft,
    [Description("This contract is in draft mode. You can save your progress without filling required fields. The contract stays in draft until all required fields are completed and the Activate button is clicked.")]
    ContractDraftModeMessage
}

[AutoInit]
public static class ContractAlert
{
    public static readonly AlertTypeSymbol ContractActivated;
    public static readonly AlertTypeSymbol ContractDeactivated;
    public static readonly AlertTypeSymbol ContractReactivated;
    public static readonly AlertTypeSymbol ContractAboutToExpire;
    public static readonly AlertTypeSymbol ContractAboutToExpireSecondWarning;
    public static readonly AlertTypeSymbol ContractExpired;
    public static readonly AlertTypeSymbol ContractComingTermination;
    public static readonly AlertTypeSymbol ContractManuallyRenewed;
    public static readonly AlertTypeSymbol ContractAutomaticallyRenewed;
    public static readonly AlertTypeSymbol ContractRemoved;
}

public enum ContractAlertMessage
{
    [Description("Contract [Target] was activated")]
    ContractTargetWasActivated,
    [Description("Contract [Target] was deactivated")]
    ContractTargetWasDeactivated,
    [Description("Contract [Target] was reactivated")]
    ContractTargetWasReactivated,
    [Description("Contract [Target] will expire on {0}")]
    ContractTargetWillExpireOn0,
    [Description("Contract [Target] has expired on {0}")]
    ContractTargetHasExpiredOn0,
    [Description("Contract [Target] will be terminated")]
    ContractTargetWillBeTerminated,
    [Description("Contract [Target] has been manually renewed")]
    ContractTargetHasBeenManuallyRenewed,
    [Description("Contract [Target] has been automatically renewed")]
    ContractTargetHasBeenAutomaticallyRenewed,
    [Description("Contract [Target] has been deletet")]
    ContractTargetHasBeenDeletet,
}
