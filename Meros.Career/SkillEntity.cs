using Signum.Authorization;
using Signum.Files;

namespace Meros.Career;


[EntityKind(EntityKind.Main, EntityData.Master)]
public class SkillGroupEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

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

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Group} - {Name}");
}

[AutoInit]
public static class SkillSubGroupOperation
{
    public static readonly ExecuteSymbol<SkillEntity> Save;
    public static readonly DeleteSymbol<SkillEntity> Delete;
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
public class EducationEntity : Entity
{
    public EducationType Type { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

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

public enum EducationType
{
    Course,
    Certificate
}

[AutoInit]
public static class LearningOperation
{
    public static readonly ExecuteSymbol<EducationEntity> Save;
    public static readonly DeleteSymbol<EducationEntity> Delete;
}


[EntityKind(EntityKind.String, EntityData.Master)]
public class ExperienceEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string ProjectName { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Company { get; set; }

    public DateOnly? From { get; set; }

    public DateOnly? To { get; set; }

    public Lite<UserEntity> User { get; set; }

    [PreserveOrder, NoRepeatValidator]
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
    public Lite<PracticeEntity> Practice { get; set; }

    public PracticeMode PracticeMode { get; set; }

    public Lite<UserEntity>? User { get; set; }
    
    public Lite<SkillGroupEntity>? SkillGroup { get; set; }

    public Lite<SkillEntity>? Skill { get; set; }
    
    public SkillLevel Level { get; set; }

    public string? Title { get; set; }
}

public enum PracticeMode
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
