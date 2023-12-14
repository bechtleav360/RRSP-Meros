using Meros.Tasks;
using Meros.WorkLogs;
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

    [NotNullValidator, ForceNotNullable]
    public AbsenceTimeType? Type { get; set; }
    
    public AbsenceTimeState State { get; set; }

    public Lite<UserEntity>? HRSupervisor { get; set; }
    
    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> Principals { get; set; } = new MList<Lite<UserEntity>>();

    public DateTime? EmailSentAt { get; set; }

    public bool IsHalfDay { get; set; }

    public HalfDayType? HalfDay { get; set; }

    public Lite<TaskEntity>? Task { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? Comment { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} from {StartDate.ToShortDateString()} to {EndDate.ToShortDateString()}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(StartDate) && StartDate > EndDate)
            return ValidationMessage._0ShouldBeLessThanOrEqual1.NiceToString(pi.NiceName(), NicePropertyName(() => EndDate));

        if (pi.Name == nameof(EndDate) && StartDate > EndDate)
            return ValidationMessage._0ShouldBeGreaterThanOrEqual1.NiceToString(pi.NiceName(), NicePropertyName(() => StartDate));

        if (pi.Name == nameof(IsHalfDay) && IsHalfDay && StartDate != EndDate)
            return AbsenceTimeMessage.HalfDayAbsenceIsNotPossibleBecauseStartDateAndEndDateAreNotEqual.NiceToString();

        if (pi.Name == nameof(HalfDay) && IsHalfDay && HalfDay == null)
            return AbsenceTimeMessage.HalfDayTypeIsNotSelected.NiceToString();

        if (pi.Name == nameof(Type) && Type == AbsenceTimeType.Other)
        {
            if(Task == null || Comment.IsNullOrEmpty())
                return AbsenceTimeMessage.WhenAbsenceTypeIsOtherTaskAndCommentAreManadatory.NiceToString();

            if(!Task.Retrieve().Mixin<TaskAbsenceMixin>().IsBookableAsAbsenceTime)
                return AbsenceTimeMessage.SelectedTaskIsNotBookableForAbsenceTime.NiceToString();
        }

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

public enum AbsenceTimeType
{
    Vacation,
    Illness,
    Other,
}

public enum HalfDayType
{
    Morning,
    Afternoon
}

public enum AbsenceTimeMessage
{
    IsOverlappingWithOtherAbsenceTime,
    AbsenceEmailRequiredDataIsNotSet,
    Today,
    [Description("{0} days")]
    _0Days,
    IllnessIsNotChecked,
    AbsenceEmailAddressIsNotConfigured,
    HRSupervisorEmailIsNotConfigured,
    DefaultEmailRecipients,
    [Description("In normal cases doesn't require to write anything here Only use if you want to give additional description.")]
    InNormalCasesDoesntRequireToWriteAnyThingHereOnlyUseIfYouWantToGiveAdditionalDescription,
    HalfDayAbsenceIsNotPossibleBecauseStartDateAndEndDateAreNotEqual,
    HalfDayTypeIsNotSelected,
    [Description("This Email will not saved in Database but you will get a copy as CC.")]
    ThisEmailWillNotSavedInDatabaseButYouWillGetACopyAsCC,
    AbsenceTimeTaskIsNotConfigured,
    [Description("When absence type is Other, Task and Comment are mandatory.")]
    WhenAbsenceTypeIsOtherTaskAndCommentAreManadatory,
    SelectedTaskIsNotBookableForAbsenceTime
}


[AutoInit]
public static class AbsenceTimeAlert
{
    public static readonly AlertTypeSymbol AbsenceTimeCreated;
    public static readonly AlertTypeSymbol AbsenceTimeDeleted;
}

public enum AbsenceTimeAlertMessage
{
    [Description("{0} is absence from {1} to {2}.")]
    _0IsAbsenceFrom1To2,

    [Description("{0} deleted the absence from {1} to {2}.")]
    _0DeletedTheAbsenceFrom1To2,
}

public class AbsenceTimeEmailModel : ModelEntity
{
    public Lite<UserEntity> User { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> Principals { get; set; } = new MList<Lite<UserEntity>>();

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> OtherPersons { get; set; } = new MList<Lite<UserEntity>>();

    public DateOnly EndDate { get; set; }

    public FileEntity? Attachment { get; set; }

    [StringLengthValidator(MultiLine =true)]
    public string? AdditionalNote { get; set; }

    public string AccessToken { get; set; }
}


public class TaskAbsenceMixin : MixinEntity
{
    TaskAbsenceMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public bool IsBookableAsAbsenceTime { get; set; }
}
