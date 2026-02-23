using DocumentFormat.OpenXml.Wordprocessing;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class CareerSkillGroupStepEntity : Entity
{
    public Lite<CareerSkillGroupEntity> SkillGroup { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 1)]
    public int Step { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillLevelEmbedded> SkillLevels { get; set; } = new MList<SkillLevelEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{SkillGroup} (Step {Step})");
}


public class CareerSkillGroupStepModel : ModelEntity
{
    public Lite<CareerSkillGroupEntity> SkillGroup { get; set; }

    public int Step { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{SkillGroup} (Step {Step})");
}

    [AutoInit]
public static class CareerSkillGroupStepOperation
{
    public static readonly ExecuteSymbol<CareerSkillGroupStepEntity> Save;
    public static readonly DeleteSymbol<CareerSkillGroupStepEntity> Delete;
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

    [Ignore, QueryableProperty, PreserveOrder]
    public MList<CareerSkillGroupEntity> SkillGroups { get; set; } = new MList<CareerSkillGroupEntity>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(SkillGroups))
        {
            var duplicates = (from sg in SkillGroups
                              from s in sg.Skills
                              select new { s, sg })
                              .GroupBy(a => a.s)
                              .Where(g => g.Count() > 1)
                              .ToList();

            if (duplicates.Any())
                return duplicates.ToString(a => PositionMessage.Skill0IsDuplicatedIn1.NiceToString(a.Key, a.CommaAnd(b => b.sg.Name)), "\n");
        }

        return base.PropertyValidation(pi);
    }
}

[EntityKind(EntityKind.Part, EntityData.Master)]
public class CareerSkillGroupEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]
    public Lite<CareerPathEntity> CareerPath { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public bool IsOptional { get; set; }

    [NoRepeatValidator, PreserveOrder]
    public MList<Lite<SkillEntity>> Skills { get; set; } = new();

    public int Order { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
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

    ThePositionIsNotUsed,

    [Description("Skill {0} is duplicated in {1}")]
    Skill0IsDuplicatedIn1,
}

