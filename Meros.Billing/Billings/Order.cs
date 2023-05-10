using Agile360.Working;
using Signum.Authorization;
using Signum.Files;
using Signum.Word;

namespace Agile360.Billing;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class OrderEntity : Entity
{
    public OrderEntity()
    {
        this.BindParent();
    }

    public DateTime CreationDate { get; private set; } = Clock.Now;

    public OrderState State { get; set; }

    [UniqueIndex(AllowMultipleNulls = true)]
    [StringLengthValidator(Max = 100)]
    public string? NavisionOrderNumber { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? OrderDesignation { get; set; }

    public Lite<UserEntity>? SignatureEmailReceiver { get; set; }

    public Lite<UserEntity>? OverrideAccountingEmailReceiver { get; set; }

    public Lite<WordTemplateEntity>? WordTemplate { get; set; }

    public Lite<CustomerEntity> Customer { get; set; }

    [Ignore, QueryableProperty] //virtual Mlist
    [BindParent]
    public MList<OrderTimeCategoryEntity> TimeCategories { get; set; } = new MList<OrderTimeCategoryEntity>();

    public bool AvoidBookingOverLimit { get; set; }
    
    [DecimalsValidator, Unit("€")]
    public decimal? MaxCost { get; set; }

    [PreserveOrder, NoRepeatValidator]
    [DefaultFileType(nameof(AttachmentFileType.Attachment), nameof(AttachmentFileType))]
    public MList<FilePathEmbedded> Attachments { get; set; } = new MList<FilePathEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{NavisionOrderNumber} - {Customer} - {OrderDesignation}");

    protected override bool IsPropertyReadonly(PropertyInfo pi)
    {
        if (pi.Name == nameof(MaxCost) && !AvoidBookingOverLimit)
            return true;

        return base.IsPropertyReadonly(pi); 
    }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(TimeCategories) && !TimeCategories.Any(tc => tc.IsDefault))
            return OrderMessage.AtLeastOneDefaultTimeCategoryIsNeeded.NiceToString();

        return validator.Validate(this, pi) ??  base.PropertyValidation(pi);
    }

    static StateValidator<OrderEntity, OrderState> validator = new StateValidator<OrderEntity, OrderState>(
m => m.State, m => m.WordTemplate, m => m.NavisionOrderNumber, m => m.SignatureEmailReceiver)
        {
{OrderState.Draft,      null,              null,                    null        },
{OrderState.Active,     true,              true,                    true        },
{OrderState.Closed,     null,              null,                    null        },
        };
}

public enum OrderState
{
    Draft, 
    Active,
    Closed,
}

public enum OrderMessage
{
    BilledCost,
    BilledTime,
    ConsumedCost,
    ConsumedTime,
    ConsumedPercentage,
    BillableTime,
    Cost,
    IsComplex,
    AtLeastOneDefaultTimeCategoryIsNeeded,
    [Description("The Order {0} in not active yet")]
    TheOrder0IsNotActiveYet,
    [Description("Customer {0} has no Name for Billing")]
    Customer0HasNoNameForBilling,
    PricePerDay,
    Difference,
    RemainingTime,
    RemainingCost,
    LastBillableWorkLog,
    [Description("This will {0} all the order positions from this order. Continue?")]
    ThisWill0AllTheOrderPositionsFromThisOrderContinue,
    [Description("Order Position {0} does not allow to book over the time limit. Contact {1}")]
    OrderPosition0DoesNotAllowToBookOverTheTimeLimitContact1,
    [Description("Order {0} does not allow to book over the cost limit. Contact {1}")]
    Order0DoesNotAllowToBookOverTheCostLimitContact1,
    ExternalConsumedTime,
    TotalPrice,
    MaxTime,
    [Description("Total price is calculated based on {0} €/hr")]
    TotalPriceIsCalculatedBasedOn0,
    ExternalBilledTime,
    InternalConsumedTime,
    InternalBilledTime,
    BudgetOverview,
    CalculatedMaxCost,
}

[AutoInit]
public static class OrderOperation
{
    public static readonly ConstructSymbol<OrderEntity>.Simple Create;
    public static readonly ExecuteSymbol<OrderEntity> Save;
    public static readonly ExecuteSymbol<OrderEntity> Activate;
    public static readonly ExecuteSymbol<OrderEntity> Reactivate;
    public static readonly ExecuteSymbol<OrderEntity> BackToDraft;
    public static readonly ExecuteSymbol<OrderEntity> Close;
    public static readonly DeleteSymbol<OrderEntity> Delete;
}

public class OrderTemplateMixin : MixinEntity
{
    OrderTemplateMixin(ModifiableEntity mainEntity, MixinEntity? next) : base(mainEntity, next)
    {
    }

    [StringLengthValidator(Max = 100)]
    public string? AccountingKeyword { get; set; }

    [StringLengthValidator(Max = 20)]
    [Format(FormatAttribute.Color)]
    public string? ColorForBilling { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(AccountingKeyword) && string.IsNullOrEmpty(AccountingKeyword) && this.MainEntity is WordTemplateEntity &&
            ((WordTemplateEntity)this.MainEntity).Query != null &&
            ((WordTemplateEntity)this.MainEntity).Query.Key == QueryUtils.GetKey(typeof(BillingDocumentFileEntity)))
        {
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());
        }

        return base.PropertyValidation(pi);
    }
}

[EntityKind(EntityKind.SharedPart, EntityData.Master)]
public class OrderTimeCategoryEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public bool IsDefault { get; set; }

    [NotNullValidator(Disabled = true)]
    public Lite<OrderEntity> Order { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public class OrderBudgetModel : ModelEntity
{
    public decimal? ConsumedCost { get; set; }
    public decimal? BilledCost { get; set; }
    public decimal? MaxCost { get; set; }
}

[AutoInit]
public static class OrderFileType
{
    public static readonly FileTypeSymbol Attachment;
}


public class ProjectBillingMixin : MixinEntity
{
    ProjectBillingMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [Unit("€")]
    public decimal AverageDailyRate { get; set; }
}
