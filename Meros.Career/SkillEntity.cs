using Signum.Authorization;
using Signum.Files;

namespace Meros.Career;


[EntityKind(EntityKind.Main, EntityData.Master, IsLowPopulation = true)]
public class SkillSubTopicEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<SkillTopicEntity> Topic { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public class SkillSubTopicLiteModel : ModelEntity
{
    public string Name { get; set; }

    public Lite<SkillTopicEntity> Topic { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

}

[AutoInit]
public static class SkillSubTopicOperation
{
    public static readonly ExecuteSymbol<SkillSubTopicEntity> Save;
    public static readonly DeleteSymbol<SkillSubTopicEntity> Delete;
}

[EntityKind(EntityKind.String, EntityData.Master)]
public class SkillTopicEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }



    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class SkillTopicOperation
{
    public static readonly ExecuteSymbol<SkillTopicEntity> Save;
    public static readonly DeleteSymbol<SkillTopicEntity> Delete;
}



[EntityKind(EntityKind.Main, EntityData.Master)]
public class SkillEntity : Entity, ICanBeOrdered
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public int Order { get; set; }

    [NumberBetweenValidator(1, 7)]
    public int NumLevels { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    // Relative path of the source .md file under topics/ (e.g. "05_Foundational_Skills/1_Personal_Development/Initiative.md")
    [StringLengthValidator(Max = 300)]
    public string? FromFile { get; set; }

    public SkillState State { get; set; }

    public Lite<SkillSubTopicEntity>? SubTopic { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillLevelDescriptionEmbedded> LevelDescriptions { get; set; } = new MList<SkillLevelDescriptionEmbedded>();

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(LevelDescriptions))
        {
            return NoRepeatValidatorAttribute.ByKey(LevelDescriptions, a => a.Level);
        }
        return base.PropertyValidation(pi);
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public enum SkillState
{
    Draft,
    Accepted,
    Rejected,
}

[AutoInit]
public static class SkillPermission
{
    public static PermissionSymbol ManageSkills;
}

public class SkillLevelDescriptionEmbedded : EmbeddedEntity
{
    public int Level { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Level.ToString());
}

[AutoInit]
public static class SkillOperation
{
    public static readonly ExecuteSymbol<SkillEntity> Save;
    public static readonly ExecuteSymbol<SkillEntity> Accept;
    public static readonly ExecuteSymbol<SkillEntity> Reject;
    public static readonly ExecuteSymbol<SkillEntity> Rollback;
    public static readonly DeleteSymbol<SkillEntity> DeleteWithConnections;
    public static readonly DeleteSymbol<SkillEntity> Delete;
}

public class SkillLiteModel : ModelEntity
{
    public string Name { get; set; }

    public Lite<SkillSubTopicEntity>? SubTopic { get; set; }

    public int NumLevels { get; set; }

    public SkillState State { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}


public class SkillMatrixModel : ModelEntity
{
    public Lite<CareerPathEntity> CareerPath { get; set; }

    public Lite<CareerSkillGroupEntity>? SkillGroup { get; set; }

    public CareerPathMode CareerPathMode { get; set; }

    public Lite<UserEntity>? User { get; set; }

    public bool OnlyActiveUsers { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<SkillEntity>> Skills { get; set; } = new MList<Lite<SkillEntity>>();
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
    Skill
}
