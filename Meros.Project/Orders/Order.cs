using Meros.Project.Customers;
using Signum.Authorization;
using Signum.Files;
using Signum.Word;

namespace Meros.Project.Orders;


[EntityKind(EntityKind.Main, EntityData.Master)]
public class OrderProjectEntity : Entity
{
    public OrderProjectEntity()
    {
        this.BindParent();
    }

    public DateTime CreationDate { get; private set; } = Clock.Now;

    public OrderState State { get; set; }

    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string? NavisionOrderNumber { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<IDomainEntity>> Domains { get; set; } = [];

    [StringLengthValidator(Max = 200)]
    public string? OrderDesignation { get; set; }

    public Lite<UserEntity>? SignatureEmailReceiver { get; set; }

    public Lite<UserEntity>? OverrideAccountingEmailReceiver { get; set; }
    
    public Lite<CustomerEntity> Customer { get; set; }

    [Ignore, QueryableProperty] //virtual Mlist
    [BindParent]
    public MList<OrderTimeCategoryEntity> TimeCategories { get; set; } = new MList<OrderTimeCategoryEntity>();

    public bool AvoidBookingOverLimit { get; set; }
    
    public bool IsInternal { get; set; }
    
    [DecimalsValidator, Unit("€")]
    public decimal? MaxCost { get; set; }

    [PreserveOrder, NoRepeatValidator]
    [DefaultFileType(nameof(OrderAttachmentFileType.Attachment), nameof(OrderAttachmentFileType))]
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

    static StateValidator<OrderProjectEntity, OrderState> validator = new StateValidator<OrderProjectEntity, OrderState>(
m => m.State, m => m.NavisionOrderNumber, m => m.SignatureEmailReceiver)
        {
{OrderState.Draft,      null,                    null        },
{OrderState.Active,     true,                    true        },
{OrderState.Closed,     null,                    null        },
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

    [Description("The order {0} has no default time category")]
    TheOrder0HasNoDefaultTimeCategory,
    MicroMacroTime,
    [Description("Date {0} is not in valid bookable duaration {1}")]
    Date0IsNotInValidBookableDuration1,
    IBOFTime,
    [Description("If not set, the global 'Default accounting receiver' in 'Application configuration' will be used")]
    IfNotSetTheGlobalDefaultAccountingReceiverInApplicationConfigurationWillBeUsed,
    IsInternal,
    BillingUsers
}

[AutoInit]
public static class OrderProjectOperation
{
    public static readonly ConstructSymbol<OrderProjectEntity>.Simple Create;
    public static readonly ExecuteSymbol<OrderProjectEntity> Save;
    public static readonly ExecuteSymbol<OrderProjectEntity> Activate;
    public static readonly ExecuteSymbol<OrderProjectEntity> Reactivate;
    public static readonly ExecuteSymbol<OrderProjectEntity> BackToDraft;
    public static readonly ExecuteSymbol<OrderProjectEntity> Close;
    public static readonly ExecuteSymbol<OrderProjectEntity> SetOrderPositionResponsible;
    public static readonly DeleteSymbol<OrderProjectEntity> Delete;
}

[EntityKind(EntityKind.SharedPart, EntityData.Master)]
public class OrderTimeCategoryEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public bool IsDefault { get; set; }

    [NotNullValidator(Disabled = true)]
    public Lite<OrderProjectEntity> Order { get; set; }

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

[AutoInit]
public static class OrderAttachmentFileType
{
    public static readonly FileTypeSymbol Attachment;
}


public class DomainRoleBillingMixin : MixinEntity
{
    DomainRoleBillingMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public AccessLevel Billing { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        var dr = (DomainRoleEntity)MainEntity;

        if (pi.Name == nameof(Billing) && Billing != AccessLevel.None)
            return dr.CompatibleWith(pi, (OrderProjectEntity op) => op.Domains[0]);

        return base.PropertyValidation(pi);
    }
}
