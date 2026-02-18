using DocumentFormat.OpenXml.Wordprocessing;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class CareerPathStepEntity : Entity
{
    [ImplementedBy(typeof(CareerPathEntity), typeof(CareerSpecializationEntity))]
    public Lite<ICareerPath> Career { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 1)]
    public int Step { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillLevelEmbedded> SkillLevels { get; set; } = new MList<SkillLevelEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Career} (Step {Step})");
}


public class CareerPathStepLiteModel : ModelEntity
{
    [ImplementedBy(typeof(CareerPathEntity), typeof(CareerSpecializationEntity))]
    public Lite<ICareerPath> CareerPath { get; set; }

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

public interface ICareerPath : IEntity
{

}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class CareerPathEntity : Entity, ICareerPath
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

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillInGroupEmbedded> Skills { get; set; } = new MList<SkillInGroupEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public class SkillInGroupEmbedded : EmbeddedEntity
{
    public Lite<SkillEntity> Skill { get; set; }

    public Lite<CareerSkillGroupEntity> Group { get; set; }
}


[AutoInit]
public static class CareerPathOperation
{
    public static readonly ExecuteSymbol<CareerPathEntity> Save;
    public static readonly DeleteSymbol<CareerPathEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class CareerSkillGroupEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class CareerSkillGroupOperation
{
    public static readonly ExecuteSymbol<CareerSkillGroupEntity> Save;
    public static readonly DeleteSymbol<CareerSkillGroupEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class CareerSpecializationEntity : Entity, ICareerPath
{
    public Lite<CareerPathEntity> CareerPath { get; set; }

    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [Unit("€/year")]
    public decimal? MinSalaryForDiagram { get; set; }

    [Unit("€/year")]
    public decimal? MaxSalaryForDiagram { get; set; }

    public decimal Order { get; set; }

    public Lite<PracticeEntity>? RelatedToPractice { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillInGroupEmbedded> Skills { get; set; } = new MList<SkillInGroupEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class CareerSpecializationOperation
{
    public static readonly ExecuteSymbol<CareerSpecializationEntity> Save;
    public static readonly DeleteSymbol<CareerSpecializationEntity> Delete;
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

