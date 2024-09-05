using Azure.Storage.Blobs.Models;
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

    [PreserveOrder, NoRepeatValidator, Ignore, QueryableProperty]
    public MList<SkillEntity> Skills { get; set; } = new MList<SkillEntity>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public class SkillGroupLiteModel : ModelEntity
{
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
public class SkillEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]
    public Lite<SkillGroupEntity> Group { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? SubName { get; set; }

    public int Order { get; set; }
    public int NumLevels { get; set; } = 5;

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true), Description("Skill Level 1")]
    public string? SkillLevel1 { get; set; }

    [StringLengthValidator(MultiLine = true), Description("Skill Level 2")]
    public string? SkillLevel2 { get; set; }

    [StringLengthValidator(MultiLine = true), Description("Skill Level 3")]
    public string? SkillLevel3 { get; set; }

    [StringLengthValidator(MultiLine = true), Description("Skill Level 4")]
    public string? SkillLevel4 { get; set; }

    [StringLengthValidator(MultiLine = true), Description("Skill Level 5")]
    public string? SkillLevel5 { get; set; }

    [StringLengthValidator(MultiLine = true), Description("Skill Level 6")]
    public string? SkillLevel6 { get; set; }

    [StringLengthValidator(MultiLine = true), Description("Skill Level 7")]
    public string? SkillLevel7 { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => SubName == null ? Name : $"{Name} / {SubName}");
}

[AutoInit]
public static class SkillOperation
{
    public static readonly ExecuteSymbol<SkillEntity> Save;
    public static readonly DeleteSymbol<SkillEntity> Delete;
}

public class SkillLiteModel : ModelEntity
{
    public Lite<SkillGroupEntity> Group { get; set; }

    public string Name { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? SubName { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => SubName == null ? Name : $"{Name} / {SubName}");
}


public class SkillMatrixModel : ModelEntity
{
    public Lite<CareerPathEntity> CareerPath { get; set; }


    public CareerPathMode CareerPathMode { get; set; }

    public Lite<UserEntity>? User { get; set; }

    public bool OnlyActiveUsers { get; set; }

    [ImplementedBy(typeof(SkillEntity), typeof(SkillGroupEntity))]
    public Lite<Entity>? SkillOrGroup { get; set; }

    public bool IncludeGeneralSkills { get; set; }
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
