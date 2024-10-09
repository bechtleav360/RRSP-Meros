using DocumentFormat.OpenXml.Wordprocessing;
using Signum.Authorization;
using Signum.Files;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class CertificateEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Issuer { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Level { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Role { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Product { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Subject { get; set; }

    [Unit("months")]
    public int? RenewalFrequency { get; set; }

    public DateOnly? LastUpdated { get; set; }

    [DecimalsValidator, Unit("Std")]
    public decimal? Duration { get; set; }

    [DecimalsValidator, Unit("€")]
    public decimal? Price { get; set; }

    [StringLengthValidator(Max = 100), URLValidator]
    public string? Url { get; set; }



    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillLevelEmbedded> SkillLevels { get; set; } = new MList<SkillLevelEmbedded>();

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<CertificateEntity>> Dependencies { get; set; } = new MList<Lite<CertificateEntity>>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}


[AutoInit]
public static class CertificateOperation
{
    public static readonly ExecuteSymbol<CertificateEntity> Save;
    public static readonly ConstructSymbol<TrainingEntity>.From<CertificateEntity> ConvertInTraining;
    public static readonly DeleteSymbol<CertificateEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class UserCertificateEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public Lite<CertificateEntity> Certificate { get; set; }

    public DateOnly? Date { get; set; }

    public DateOnly? ExpireDate { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? CetificationCode { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Notes { get; set; }

    [DefaultFileType(nameof(SkillCertificateFileType.Certificate), nameof(SkillCertificateFileType))]
    public FilePathEmbedded? CertificateFile { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{this.Certificate} {User}");
}

[AutoInit]
public static class UserCertificateOperation
{
    public static readonly ExecuteSymbol<UserCertificateEntity> Save;
    public static readonly DeleteSymbol<UserCertificateEntity> Delete;
}

