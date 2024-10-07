using Signum.Authorization;

namespace Meros.WorkLogs;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class WorkLocationLogEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public DateOnly Date { get; set; }

    public DateTime LastChange { get; private set; }

    public WorkLocation WorkLocation { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} {Date.ToShortDateString()} {WorkLocation}");

    protected override void PreSaving(PreSavingContext ctx)
    {
        base.PreSaving(ctx);
        LastChange = Clock.Now;
    }
}

[AutoInit]
public static class WorkLocationLogOperation
{
    public static readonly ExecuteSymbol<WorkLocationLogEntity> Save;
    public static readonly DeleteSymbol<WorkLocationLogEntity> Delete;
}

public enum WorkLocationLogMessage
{
    [Description("Where do you work today?")]
    WhereDoYouWorkToday,

    [Description("Where did you work {0}?")]
    WhereDidYouWork0,

    [Description("Where will you be working {0}?")]
    WhereWillYouBeWorking0,

    WorkLocations,
    AtTheOffice,
}

public enum WorkLocation
{
    Home,
    Office,
    Customer
}
