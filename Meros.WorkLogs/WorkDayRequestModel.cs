using Signum.Authorization;

namespace Meros.WorkLogs;

public class WorkDayRequestModel : ModelEntity
{
    public Lite<UserEntity> User { get; set; }

    public DateOnly Date { get; set; }
}

