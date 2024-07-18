

using DocumentFormat.OpenXml.Wordprocessing;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class CareerPathLevelEntity : Entity
{
    public Lite<CareerPathEntity> CareerPath { get; set; }

    public SalaryLevelEntity SalaryLevel { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillLevelEmbedded> SkillLevels { get; set; } = new MList<SkillLevelEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{CareerPath} (Level {SalaryLevel.Id})");
}


[AutoInit]
public static class CareerPathLevelOperation
{
    public static readonly ExecuteSymbol<CareerPathLevelEntity> Save;
    public static readonly DeleteSymbol<CareerPathLevelEntity> Delete;
}

public class SkillLevelEmbedded : EmbeddedEntity
{
    public SkillEntity Skill { get; set; }

    [NumberBetweenValidator(0.5, 7), DecimalsValidator]
    public decimal Level { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Level) && Skill != null)
            return ValidationLevel(Level, Skill, pi);

        return base.PropertyValidation(pi);
    }

    internal static string? ValidationLevel(decimal level, SkillEntity skill, PropertyInfo pi)
    {
        if (level <= 0 || level > skill.NumLevels)
            return ValidationMessage._0HasToBeBetween1And2.NiceToString(pi.NiceName(), skill.AllowsHalfStar ? 0.5 : 1, level);

        var rem = level % 1;
        if (rem == 0)
            return null;

        if (rem != .5m || !skill.AllowsHalfStar)
            return "Invalid decimail " + rem;

        return null;
    }
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class CareerPathEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    public Lite<OrganizationalUnitEntity> OrganizationalUnit { get; set; }

    public Lite<PracticeEntity>? RelatedToPractice { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<SkillEntity>> SpecificSkills { get; set; } = new MList<Lite<SkillEntity>>();

    

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class CareerPathOperation
{
    public static readonly ExecuteSymbol<CareerPathEntity> Save;
    public static readonly ExecuteSymbol<CareerPathEntity> RegenerateLevels;
    public static readonly DeleteSymbol<CareerPathEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master, IsLowPopulation = true)]
public class SalaryLevelEntity : Entity
{
    [Unit("€/Year")]
    public decimal MinSalary { get; set; }

    [Unit("€/Year")]
    public decimal MaxSalary { get; set; }

    //[StringLengthValidator(Max = 100)]
    //public string PositionNamePattern { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillLevelEmbedded> SkillLevels { get; set; } = new MList<SkillLevelEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"Level {Id} ({MinSalary}€ - {MaxSalary}€)");
}

[AutoInit]
public static class SalaryLevelOperation
{
    public static readonly ExecuteSymbol<SalaryLevelEntity> Save;
    public static readonly DeleteSymbol<SalaryLevelEntity> Delete;
}

public enum PositionMessage
{
    [Description("WARNING!: This position could be referenced by {0} users, but we can not be sure without the global key")]
    WarningThisPositionCouldBeReferencedBy0UsersButWeCanNotBeSureWithoutTheGlobalKey,

    [Description("WARNING!: This position is referenced by {0} users")]
    WarningThisPositionIsReferencedBy0Users,

    ThePositionIsNotUsed
}

