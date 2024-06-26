using Signum.Authorization;
using Signum.Files;

namespace Meros.Career;


[EntityKind(EntityKind.Main, EntityData.Master)]
public class SkillGroupEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public bool IsGeneral { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class SkillGroupOperation
{
    public static readonly ExecuteSymbol<SkillGroupEntity> Save;
    public static readonly DeleteSymbol<SkillGroupEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class SkillEntity : Entity
{
    public Lite<SkillGroupEntity> Group { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 200, MultiLine =true)]
    public string? Description { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true)]
    public string? KeywordsBeginner { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true)]
    public string? KeywordsIntermediate { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true)]
    public string? KeywordsAdvanced { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true)]
    public string? KeywordsMaster { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class SkillSubGroupOperation
{
    public static readonly ExecuteSymbol<SkillEntity> Save;
    public static readonly DeleteSymbol<SkillEntity> Delete;
}

public class SkillLiteModel : ModelEntity
{
    public Lite<SkillGroupEntity> Group { get; set; }

    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class UserSkillEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public SkillEntity Skill { get; set; }

    public SkillLevel Level { get; set; }

    public SkillInterest? Interest { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Skill} - {User} : {Level}");
}


[AutoInit]
public static class UserSkillOperation
{
    public static readonly ExecuteSymbol<UserSkillEntity> Save;
    public static readonly DeleteSymbol<UserSkillEntity> Delete;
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


public class SkillMatrixModel : ModelEntity
{
    public Lite<CarrerPathEntity> CarrerPath { get; set; }

    public bool IncludeGeneralSkills { get; set; }

    public CarrerPathMode CarrerPathMode { get; set; }

    public Lite<UserEntity>? User { get; set; }
    
    public Lite<SkillGroupEntity>? SkillGroup { get; set; }

    public Lite<SkillEntity>? Skill { get; set; }
    
    public SkillLevel? Level { get; set; }
}

public enum CarrerPathMode
{
    UsersAndSkills,
    OnlyUsers,
    OnlySkills,
}

public enum SkillLevel
{
    Beginner = 1,
    Intermediate,
    Advanced,
    Professional,
    Master
}

public enum SkillInterest
{
    High,
    Low
}

public enum UserSkillMessage
{    
    Optional,
    SkillMatrix,
    MySkills,
}

[AutoInit]
public static class SkillCertificateFileType
{
    public static readonly FileTypeSymbol Certificate;
}

public enum ExperienceMessage
{
    OpenInNewTab,
    PleaseFillOtherSkills,
}
