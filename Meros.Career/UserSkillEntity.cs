using Signum.Authorization;
using Signum.Files;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class UserSkillEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public SkillEntity Skill { get; set; }

    [NumberBetweenValidator(1, 5), Description("Skill Level (from Principal)")]
    public int? SkillLevelFromPrincipal { get; set; }

    [NumberBetweenValidator(1, 5), Description("Skill Level (from Talent)")]
    public int? SkillLevelFromTalent { get; set; }

    [NumberBetweenValidator(1, 5), Description("Skill Level (final)")]
    public int? SkillLevel { get; set; }

    [Description("Intereset (from Talent)")]
    public SkillInterest? InterestFromTalent { get; set; }

    public UserSkillState State { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Skill} - {User}: {SkillLevel}");

    protected override void PreSaving(PreSavingContext ctx)
    {
        if(SkillLevel == null && SkillLevelFromPrincipal == SkillLevelFromTalent)
        {
            SkillLevel = SkillLevelFromPrincipal;
        }

        base.PreSaving(ctx);
    }
}

public enum UserSkillState
{
    Estimation,
    Confirmed,
}



[AutoInit]
public static class UserSkillOperation
{
    public static readonly ExecuteSymbol<UserSkillEntity> Save;
    public static readonly DeleteSymbol<UserSkillEntity> Delete;

    public static readonly ExecuteSymbol<UserEntity> RestartSkillEstimation;
    public static readonly ExecuteSymbol<UserEntity> FinishSkillEstimations;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class LearningEntity : Entity
{
    public LearningType Type { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Issuer { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(Max = 300), URLValidator]
    public string? Url { get; set; }

    [Unit("Hrs")]
    public decimal? Duration { get; set; }

    public Lite<UserEntity> User { get; set; }

    public Lite<SkillEntity> Skill { get; set; }

    public DateOnly? Date { get; set; }

    public DateOnly? ExpireDate { get; set; }

    [DefaultFileType(nameof(SkillCertificateFileType.Certificate), nameof(SkillCertificateFileType))]
    public FilePathEmbedded? CertificateFile { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public enum LearningType
{
    Course,
    Certificate
}

[AutoInit]
public static class LearningOperation
{
    public static readonly ExecuteSymbol<LearningEntity> Save;
    public static readonly DeleteSymbol<LearningEntity> Delete;
}


[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ExperienceEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string ProjectName { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Company { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    public DateOnly? From { get; set; }

    public DateOnly? To { get; set; }

    public Lite<UserEntity> User { get; set; }

    [PreserveOrder, NoRepeatValidator, CountIsValidator(ComparisonType.GreaterThan, 0)]
    public MList<SkillEntity> UsedSkills { get; set; } = new MList<SkillEntity>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => ProjectName);
}

[AutoInit]
public static class ExperienceOperation
{
    public static readonly ExecuteSymbol<ExperienceEntity> Save;
    public static readonly DeleteSymbol<ExperienceEntity> Delete;
}
