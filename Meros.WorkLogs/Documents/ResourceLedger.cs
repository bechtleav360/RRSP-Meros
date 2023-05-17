using Meros.WorkLogs.Orders;
using Signum.Authorization;

namespace Meros.WorkLogs.Documents;
[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ResourceLedgerEntity : Entity
{
    public DateOnly Date { get; set; }

    public Lite<BillingDocumentEntity>? BillingDocument { get; set; }
    
    public Lite<OrderPositionEntity> OrderPosition { get; set; }

    public Lite<UserEntity>? User { get; set; }

    [ImplementedBy(typeof(SpecialResourceEntity), typeof(UserEntity))]
    public Lite<Entity>? TargetResource { get; set; }


    public ResourceLedgerState State { get; set; }

    [Unit("Hours")]
    public decimal TotalHours { get; set; }

    [AutoExpressionField, Unit("Days"), Format("N4")]
    public decimal TotalDays => As.Expression(() => TotalHours / 8);

    [AutoExpressionField]
    public int? CostCenter => As.Expression(() => TargetResource != null ? 376 : (int?)null);

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{OrderPosition} {TargetResource}");
}

[AutoInit]
public static class ResourceLedgerOperation
{
    public static readonly ConstructSymbol<ResourceLedgerEntity>.From<BillingDocumentEntity> CreateResourceLedgerFromBillingDocument;
    public static readonly ExecuteSymbol<ResourceLedgerEntity> Save;
    public static readonly ExecuteSymbol<ResourceLedgerEntity> Send;
    public static readonly ExecuteSymbol<ResourceLedgerEntity> Rollback;
    public static readonly ExecuteSymbol<ResourceLedgerEntity> MoveHours;
    public static readonly DeleteSymbol<ResourceLedgerEntity> Delete;
}

public class ResourceLedgerMoveHourModel : ModelEntity
{
    [ImplementedBy(typeof(UserEntity), typeof(SpecialResourceEntity))]
    public Entity TargetResource { get; set; }

    [Unit("Hours")]
    public decimal Hour { get; set; }

    public ResourceLedgerEntity SourceResourceLedger { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Hour))
        {
            if(Hour <= 0)
                return ValidationMessage._0ShouldBeGreaterThan1.NiceToString(pi.NiceName(), 0);
            if(Hour > SourceResourceLedger.TotalHours)
                return ValidationMessage._0ShouldBeLessThanOrEqual1.NiceToString(pi.NiceName(), SourceResourceLedger.TotalHours);
        }

        return base.PropertyValidation(pi);
    }
}

public enum ResourceLedgerState
{
    Draft,
    Sent,
}
