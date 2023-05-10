using Signum.Authorization;

namespace Agile360.Working;

public class WorkDayRequestModel : ModelEntity
{
    public Lite<UserEntity> User {get; set; }

    public DateOnly Date { get; set; }
}

