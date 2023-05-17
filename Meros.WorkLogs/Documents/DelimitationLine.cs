using Meros.WorkLogs.Orders;
using Signum.Authorization;

namespace Meros.WorkLogs.Documents;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class DelimitationLineEntity : Entity
{
    public Lite<DelimitationDocumentEntity> DelimitationDocument { get; set; }

    public Lite<OrderPositionEntity> OrderPosition { get; set; }

    public Lite<UserEntity> User { get; set; }

    [Unit("Hours")]
    public decimal SumHours { get; set; }

    public DelimitationLineState State { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{DelimitationDocument} {User} {SumHours} Hours");
}

[AutoInit]
public static class DelimitationLineOperation
{
    public static readonly ExecuteSymbol<DelimitationLineEntity> Save;
    public static readonly ExecuteSymbol<DelimitationLineEntity> Send;
    public static readonly ExecuteSymbol<DelimitationLineEntity> Rollback;
    public static readonly ExecuteSymbol<DelimitationLineEntity> Resolve;
    public static readonly DeleteSymbol<DelimitationLineEntity> Delete;
}


public enum DelimitationMessage
{
    RealTimeSumHours
}

public enum DelimitationLineState
{
    Draft,
    Sent,
    Resolved,
}
