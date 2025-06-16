using Signum.Authorization;
using Signum.Files;

namespace Meros.Project.Orders;

[EntityKind(EntityKind.Main, EntityData.Master, IsLowPopulation =true)]
public class BillingTypeEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public OrderPositionType Type { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class BillingTypeOperation
{
    public static readonly ExecuteSymbol<BillingTypeEntity> Save;
    public static readonly DeleteSymbol<BillingTypeEntity> Delete;
}

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class OrderPositionEntity : Entity
{
    public DateTime CreationDate { get; private set; } = Clock.Now;

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectEntity>> Projects { get; private set; } = new MList<Lite<ProjectEntity>>();

    [StringLengthValidator(Max = 100)]
    public string Role { get; set; }

    [StringLengthValidator(Max = 100)]
    public string OrderReference { get; set; }

    [UniqueIndex(AllowMultipleNulls = true)]
    public Guid? LegacyId { get; set; }

    public Lite<OrderProjectEntity> Order { get; set; }

    [Unit("hrs"), NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public decimal? TotalMaxTime { get; set; }

    public bool AvoidBookingOverLimit { get; set; }
    
    public Lite<OrderPositionEntity>? Successor { get; set; }

    [DecimalsValidator, Unit("€/hr")]
    public decimal? PricePerHour { get; set; }

    [DecimalsValidator, Unit("€")]
    public decimal? TotalPrice { get; set; }

    [StringLengthValidator(Max = 300)]
    public string? Remarks { get; set; }

    public OrderPositionState State { get; set; }

    public BillingTypeEntity Type { get; set; }

    public bool IsLegacy { get; set; }

    public Lite<UserEntity>? Responsible { get; set; }

    public DateOnly? BookableFrom { get; set; }
    public DateOnly? BookableTo { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Role} - {Order}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(PricePerHour) && !IsLegacy && Type?.Type == OrderPositionType.Billable && (PricePerHour == null || PricePerHour <= 1))
        {
            return ValidationMessage._0ShouldBeGreaterThan1.NiceToString(pi.NiceName(), 1);
        }

        if (pi.Name == nameof(TotalMaxTime) && Type?.Type != OrderPositionType.Billable && (TotalMaxTime == null || TotalMaxTime <= 0))
        {
            return ValidationMessage._0ShouldBeGreaterThan1.NiceToString(pi.NiceName(), 0);
        }

        return base.PropertyValidation(pi);
    }

    protected override void PreSaving(PreSavingContext ctx)
    {
        TotalPrice = (PricePerHour * TotalMaxTime)?.RoundTo(2);

        base.PreSaving(ctx);
    }
}

[AutoInit]
public static class OrderPositionOperation
{
    public static readonly ExecuteSymbol<OrderPositionEntity> Save;
    public static readonly DeleteSymbol<OrderPositionEntity> Delete;

    public static readonly ExecuteSymbol<OrderPositionEntity> Reactivate;
    public static readonly ExecuteSymbol<OrderPositionEntity> Close;
}

public enum OrderPositionState
{
    Active,
    Closed,
}

public enum OrderPositionType
{
    Billable,
    IBOF,
    [Description("Micro / Macro")]
    MicroMacro,
    NotBillable,
    Presale
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ExternalBillableConceptEntity : Entity
{
    public DateTime CreationDate { get; set; } = Clock.Now;

    public Lite<OrderPositionEntity> OrderPosition { get; set; }

    [Unit("hrs")]
    public decimal TotalHours { get; set; }

    public DateOnly? StartDate { get; set; }
    
    public DateOnly? EndDate { get; set; }

    [StringLengthValidator(Max = 200, MultiLine =true)]
    public string? Resource { get; set; }

    public DateOnly? BilledOn { get; set; }

    [DefaultFileType(nameof(ExternalBillableConceptFileType.Attachment), nameof(ExternalBillableConceptFileType))]
    public FilePathEmbedded? Attachment{ get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{OrderPosition}");
}

[AutoInit]
public static class ExternalBillableConceptOperation
{
    public static readonly ExecuteSymbol<ExternalBillableConceptEntity> Save;
    public static readonly DeleteSymbol<ExternalBillableConceptEntity> Delete;
}

public class OrderPositionBudgetModel : ModelEntity
{
    public decimal ExternalConsumedTime { get; set; }
    public decimal ExternalBilledTime { get; set; }
    public decimal InternalConsumedTime { get; set; }
    public decimal InternalBilledTime { get; set; }
    public decimal? TotalMaxTime { get; set; }
}

[AutoInit]
public static class ExternalBillableConceptFileType
{
    public static readonly FileTypeSymbol Attachment;
}
