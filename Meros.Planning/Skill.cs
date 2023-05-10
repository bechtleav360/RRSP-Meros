using Signum.Authorization;
using Signum.Files;

namespace Agile360.ProMT;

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
public class SkillSubGroupEntity : Entity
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
    public static readonly ExecuteSymbol<SkillSubGroupEntity> Save;
    public static readonly DeleteSymbol<SkillSubGroupEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class UserSkillEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public SkillSubGroupEntity SkillSubGroup { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Title { get; set; }

    public SkillLevel Level { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<UserSkillCertificateEmbedded> Certificates { get; set; } = new MList<UserSkillCertificateEmbedded>();

    [PreserveOrder, NoRepeatValidator]
    public MList<UserSkillExperienceEmbedded> Experiences { get; set; } = new MList<UserSkillExperienceEmbedded>();

    [PreserveOrder, NoRepeatValidator]
    public MList<UserSkillTrainingEmbedded> Trainings { get; set; } = new MList<UserSkillTrainingEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{SkillSubGroup} - {Title}");
}

[AutoInit]
public static class UserSkillOperation
{
    public static readonly ExecuteSymbol<UserSkillEntity> Save;
    public static readonly DeleteSymbol<UserSkillEntity> Delete;
}

public class UserSkillCertificateEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100)]
    public string Title { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Issuer { get; set; }

    public DateOnly? Date { get; set; }

    public DateOnly? ExpireDate { get; set; }

    [DefaultFileType(nameof(SkillCertificateFileType.Certificate), nameof(SkillCertificateFileType))]
    public FilePathEmbedded? CertificateFile{ get; set; }
}

public class UserSkillExperienceEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100)]
    public string Title { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Company { get; set; }

    public DateOnly? From { get; set;}
    
    public DateOnly? To { get; set;}
}

public class UserSkillTrainingEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100)]
    public string Title { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Institue { get; set; }

    public DateOnly? Date { get; set;}

    [Unit("Hrs")]
    public decimal? Duration { get; set; }
}

public class SkillMatrixModel : ModelEntity
{
    public Lite<UserEntity>? User { get; set; }
    
    public Lite<SkillGroupEntity>? SkillGroup { get; set; }

    public Lite<SkillSubGroupEntity>? SkillSubGroup { get; set; }
    
    public SkillLevel? Level { get; set; }

    public string? Title { get; set; }
}

public enum SkillLevel
{
    Beginner = 1,
    Intermediate,
    Advanced,
    Professional,
    Master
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
