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

    public bool Expirable { get; set; }

    [StringLengthValidator(Max = 100), URLValidator]
    public string? Url { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillDegreeEmbedded> SkillDegrees { get; set; } = new MList<SkillDegreeEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public enum TrainingType
{
    Course,
    Certificate,
}


[AutoInit]
public static class TrainingOperation
{
    public static readonly ExecuteSymbol<TrainingEntity> Save;
    public static readonly DeleteSymbol<TrainingEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class UserTrainingEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public Lite<TrainingEntity> Training { get; set; }

    public DateOnly? Date { get; set; }

    public DateOnly? ExpireDate { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? CetificationCode { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Notes { get; set; }

    [DefaultFileType(nameof(SkillCertificateFileType.Certificate), nameof(SkillCertificateFileType))]
    public FilePathEmbedded? CertificateFile { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{this.Training}");
}

[AutoInit]
public static class UserTrainingOperation
{
    public static readonly ExecuteSymbol<UserTrainingEntity> Save;
    public static readonly DeleteSymbol<UserTrainingEntity> Delete;
}

