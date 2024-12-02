using DocumentFormat.OpenXml.Wordprocessing;
using Signum.Authorization;
using Signum.Files;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class TrainingEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public TrainingType Type { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Issuer { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [DecimalsValidator, Unit("Std")]
    public decimal? Duration { get; set; }

    [DecimalsValidator, Unit("€")]
    public decimal? Price { get; set; }

    [StringLengthValidator(Max = 100), URLValidator]
    public string? Url { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillLevelEmbedded> SkillLevels { get; set; } = new MList<SkillLevelEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public enum TrainingType
{
    Course,
}


[AutoInit]
public static class TrainingOperation
{
    public static readonly ExecuteSymbol<TrainingEntity> Save;
    public static readonly ConstructSymbol<CertificateEntity>.From<TrainingEntity> ConvertInCertificate;
    public static readonly DeleteSymbol<TrainingEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional), Mixin(typeof(CorruptMixin))]
public class UserTrainingEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public Lite<TrainingEntity> Training { get; set; }

    public DateOnly? StartDate { get; set; }

    public DateOnly? EndDate { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Notes { get; set; }

    [DefaultFileType(nameof(SkillCertificateFileType.Certificate), nameof(SkillCertificateFileType))]
    public FilePathEmbedded? AssistanceCertificateFile { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{this.Training} - {this.User}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(StartDate) && Corruption.Strict && !StartDate.HasValue)
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());

        if (pi.Name == nameof(EndDate) && EndDate.HasValue && StartDate.HasValue && EndDate < StartDate)
            return ValidationMessage._0ShouldBe12.NiceToString(pi.NiceName(), ComparisonType.GreaterThanOrEqualTo.NiceToString(), NicePropertyName(() => StartDate));

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class UserTrainingOperation
{
    public static readonly ExecuteSymbol<UserTrainingEntity> Save;
    public static readonly DeleteSymbol<UserTrainingEntity> Delete;
}

