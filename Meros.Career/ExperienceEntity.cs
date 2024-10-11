using Signum.Authorization;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ExperienceEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string ProjectName { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Customer { get; set; }

    public bool InPreviousEmployer { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    public DateOnly? From { get; set; }

    public DateOnly? To { get; set; }

    public Lite<UserEntity> User { get; set; }

    [PreserveOrder, NoRepeatValidator, CountIsValidator(ComparisonType.GreaterThan, 0)]
    public MList<SkillLevelEmbedded> UsedSkills { get; set; } = new MList<SkillLevelEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => ProjectName);
}

[AutoInit]
public static class ExperienceOperation
{
    public static readonly ExecuteSymbol<ExperienceEntity> Save;
    public static readonly DeleteSymbol<ExperienceEntity> Delete;
}
