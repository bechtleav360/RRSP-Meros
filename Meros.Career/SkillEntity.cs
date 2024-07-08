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
    public SkillGroupEntity Group { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 200, MultiLine =true)]
    public string? Description { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true), Description("Skill Level 1")]
    public string? SkillLevel1 { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true), Description("Skill Level 1")]
    public string? SkillLevel2 { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true), Description("Skill Level 1")]
    public string? SkillLevel3 { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true), Description("Skill Level 1")]
    public string? SkillLevel4 { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true), Description("Skill Level 1")]
    public string? SkillLevel5 { get; set; }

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


public class SkillMatrixModel : ModelEntity
{
    public Lite<CareerPathEntity> CarrerPath { get; set; }

    public bool IncludeGeneralSkills { get; set; }

    public CareerPathMode CareerPathMode { get; set; }

    public Lite<UserEntity>? User { get; set; }
    
    public Lite<SkillGroupEntity>? SkillGroup { get; set; }

    public Lite<SkillEntity>? Skill { get; set; }

    [NumberBetweenValidator(1, 5)]
    public int? Level { get; set; }
}

public enum CareerPathMode
{
    UsersAndSkills,
    OnlyUsers,
    OnlySkills,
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
