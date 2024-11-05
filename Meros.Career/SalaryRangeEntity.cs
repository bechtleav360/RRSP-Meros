

using DocumentFormat.OpenXml.Wordprocessing;
using Signum.Utilities;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class CareerPathStepEntity : Entity
{
    public Lite<CareerPathEntity> CareerPath { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 1)]
    public int Step { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillLevelEmbedded> SkillLevels { get; set; } = new MList<SkillLevelEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{CareerPath} (Step {Step})");
}


public class CareerPathStepLiteModel : ModelEntity
{
    public Lite<CareerPathEntity> CareerPath { get; set; }

    public int Step { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{CareerPath} (Step {Step})");
}

    [AutoInit]
public static class CareerPathStepOperation
{
    public static readonly ExecuteSymbol<CareerPathStepEntity> Save;
    public static readonly DeleteSymbol<CareerPathStepEntity> Delete;
}

public class SkillLevelEmbedded : EmbeddedEntity, IEquatable<SkillLevelEmbedded>
{
    public SkillEntity Skill { get; set; }

    [NumberBetweenValidator(1, 7)]
    public int Level { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Level) && Skill != null)
            return ValidationLevel(Level, Skill, pi);

        return base.PropertyValidation(pi);
    }

    internal static string? ValidationLevel(decimal level, SkillEntity skill, PropertyInfo pi)
    {
        if (level <= 0 || level > skill.NumLevels)
            return ValidationMessage._0HasToBeBetween1And2.NiceToString(pi.NiceName(), 1, level);

        return null;
    }

    internal SkillLevelEmbedded Clone() => new SkillLevelEmbedded
    {
        Skill = Skill,
        Level = Level,
    };

    public override int GetHashCode()
    {
        return Skill?.GetHashCode() ?? 0;
    }

    public override bool Equals(object? other) => other is SkillLevelEmbedded sl && Equals(sl);
    public bool Equals(SkillLevelEmbedded? other)
    {
        return other != null && other.Skill.Is(Skill);
    }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Skill}");
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class CareerPathEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [Unit("€/year")]
    public decimal MinSalaryForDiagram { get; set; }
    
    [Unit("€/year")]
    public decimal MaxSalaryForDiagram { get; set; }

    public decimal Order { get; set; }

    public Lite<OrganizationalUnitEntity> OrganizationalUnit { get; set; }

    public Lite<PracticeEntity>? RelatedToPractice { get; set; }

    [PreserveOrder]
    public MList<SkillWithGroupEmbedded> SpecificSkills { get; set; } = new MList<SkillWithGroupEmbedded>();

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(SpecificSkills))
        {
            var res = NoRepeatValidatorAttribute.ByKey(SpecificSkills, a => a.Skill);

            if (res != null)
                return res;

            res = SpecificSkills
                .Where(a => a.AlternativeGroup != null)
                .GroupBy(a => a.AlternativeGroup)
                .Where(gr => gr.Select(a => a.Group).Distinct().Count() > 1)
                .ToString(gr => $"{gr.Key} is duplicated in {gr.Select(a => a.Group).Distinct().CommaAnd()}", ", ");

            if (res.HasText())
                return res;

            return null;
        }

        return base.PropertyValidation(pi);
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public class SkillWithGroupEmbedded : EmbeddedEntity
{
    public Lite<SkillEntity> Skill { get; set; }

    public Lite<SkillGroupEntity> Group { get; set; }
    
    public Lite<SkillAlternativesGroupEntity>? AlternativeGroup { get; set; }
}

[AutoInit]
public static class CareerPathOperation
{
    public static readonly ExecuteSymbol<CareerPathEntity> Save;
    public static readonly DeleteSymbol<CareerPathEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master, IsLowPopulation = true)]
public class SalaryRangeEntity : Entity
{
    [Unit("€/Year")]
    public decimal MinSalary { get; set; }

    [Unit("€/Year")]
    public decimal MaxSalary { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"Range {Id} ({MinSalary}€ - {MaxSalary}€)");
}

[AutoInit]
public static class SalaryRangeOperation
{
    public static readonly ExecuteSymbol<SalaryRangeEntity> Save;
    public static readonly DeleteSymbol<SalaryRangeEntity> Delete;
}

public enum PositionMessage
{
    [Description("WARNING!: This position could be referenced by {0} users, but we can not be sure without the global key")]
    WarningThisPositionCouldBeReferencedBy0UsersButWeCanNotBeSureWithoutTheGlobalKey,

    [Description("WARNING!: This position is referenced by {0} users")]
    WarningThisPositionIsReferencedBy0Users,

    ThePositionIsNotUsed
}

