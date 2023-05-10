using Signum.Authorization;

namespace Agile360.Working;

public class CalendarModelEntiy : ModelEntity
{
    public Lite<UserEntity> User{ get; set; }

    public DateOnly CurrentMonth { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(CurrentMonth) && CurrentMonth.Day != 1)
            return "Invalid month start";

        return base.PropertyValidation(pi);
    }
}
