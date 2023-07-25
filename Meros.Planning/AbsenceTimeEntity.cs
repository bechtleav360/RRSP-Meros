using Signum.Alerts;
using Signum.Authorization;
using Signum.Files;

namespace Meros.Planning;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class AbsenceTimeEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }

    public bool Illness { get; set; }
    
    public AbsenceTimeState State { get; set; }

    public Lite<UserEntity>? HRSupervisor { get; set; }
    
    public Lite<UserEntity>? Principal { get; set; }

    public DateTime? EmailSentAt { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} from {StartDate.ToShortDateString()} to {EndDate.ToShortDateString()}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(StartDate) && StartDate > EndDate)
            return ValidationMessage._0ShouldBeLessThanOrEqual1.NiceToString(pi.NiceName(), NicePropertyName(() => EndDate));

        if (pi.Name == nameof(EndDate) && StartDate > EndDate)
            return ValidationMessage._0ShouldBeGreaterThanOrEqual1.NiceToString(pi.NiceName(), NicePropertyName(() => StartDate));

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class AbsenceTimeOperation
{
    public static readonly ConstructSymbol<AbsenceTimeEntity>.Simple Create;
    public static readonly ExecuteSymbol<AbsenceTimeEntity> Save;
    public static readonly ExecuteSymbol<AbsenceTimeEntity> SendEmail;
    public static readonly ExecuteSymbol<AbsenceTimeEntity> Delete;
}

public enum AbsenceTimeState
{
    New,
    Saved,
    Sent,
    Deleted
}

public enum AbsenceTimeMessage
{
    IsOverlappingWithOtherAbsenceTime,
    AbsenceEmailRequiredDataIsNotSet,
    Today,
    [Description("{0} days")]
    _0Days
}


[AutoInit]
public static class AbsenceTimeAlert
{
    public static readonly AlertTypeSymbol AbsenceTimeCreated;
    public static readonly AlertTypeSymbol AbsenceTimeDeleted;
}

public enum AbsenceTimeAlertMessage
{
    [Description("Unplanned absence time created [Target]")]
    UnplannedAbsenceTimeCreated,

    [Description("Unplanned absence time deleted [Target]")]
    UnplannedAbsenceTimeDeleted,
}

public class AbsenceModel : ModelEntity
{
    public Lite<UserEntity> Principal { get; set; }

    public FileEntity? Attachment { get; set; }

    [StringLengthValidator(MultiLine =true)]
    public string? Note { get; set; }

    public string AccessToken { get; set; }
}
