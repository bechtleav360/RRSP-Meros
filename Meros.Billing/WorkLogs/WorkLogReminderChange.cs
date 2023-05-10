namespace Agile360.Working;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class WorkLogReminderChangeEntity : Entity
{
    public Lite<WorkLogReminderEntity> Configuration { get; set; }

    public DateOnly PreviousStartDate { get; set; }

    public DateOnly NewStartDate { get; set; }

    [StringLengthValidator(MultiLine = true, Min = 3)]
    public string Comment { get; set; }
}


[AutoInit]
public static class WorkLogReminderChangeOperation
{
    public static readonly ExecuteSymbol<WorkLogReminderChangeEntity> Save;
    public static readonly DeleteSymbol<WorkLogReminderChangeEntity> Delete;
}

