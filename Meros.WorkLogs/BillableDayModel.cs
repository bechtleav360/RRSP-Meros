using Meros.WorkLogs.Orders;
using Signum.Authorization;

namespace Meros.WorkLogs;

public class BillableDayRequestModel : ModelEntity
{
    public DateOnly Date { get; set; }
    public Lite<UserEntity> User { get; set; }

    public Lite<OrderEntity>? Order { get; set; }
}

public class BillableDayModel : ModelEntity
{
    public DateOnly Date { get; set; }
    public Lite<UserEntity> User { get; set; }
    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<OrderEntity>> Orders { get; set; } = new MList<Lite<OrderEntity>>();
}
