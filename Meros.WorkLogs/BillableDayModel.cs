using Meros.Project.Orders;
using Signum.Authorization;

namespace Meros.WorkLogs;

public class BillableDayRequestModel : ModelEntity
{
    public DateOnly Date { get; set; }
    public Lite<UserEntity> User { get; set; }

    public Lite<OrderProjectEntity>? Order { get; set; }
}

public class BillableDayModel : ModelEntity
{
    public DateOnly Date { get; set; }
    public Lite<UserEntity> User { get; set; }
    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<OrderProjectEntity>> Orders { get; set; } = new MList<Lite<OrderProjectEntity>>();
}
