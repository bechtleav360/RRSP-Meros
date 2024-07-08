namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class PositionEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    public Lite<CareerPathEntity> CareerPath { get; set; }

    public SalaryRangeEntity SalaryRange { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillLevelEmbedded> SkillLevels { get; set; } = new MList<SkillLevelEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name} (Level {SalaryRange.Id})");
}


[AutoInit]
public static class PositionOperation
{
    public static readonly ExecuteSymbol<PositionEntity> Save;
    public static readonly DeleteSymbol<PositionEntity> Delete;
}

public class SkillLevelEmbedded : EmbeddedEntity
{
    public SkillEntity Skill { get; set; }

    [NumberBetweenValidator(1, 5)]
    public int Level { get; set; }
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
    public static readonly ExecuteSymbol<CareerPathEntity> RegeneratePositions;
    public static readonly DeleteSymbol<CareerPathEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master, IsLowPopulation = true)]
public class SalaryRangeEntity : Entity
{
    [Unit("€/Year")]
    public decimal MinSalary { get; set; }

    [Unit("€/Year")]
    public decimal MaxSalary { get; set; }

    [StringLengthValidator(Max = 100)]
    public string PositionNamePattern { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillLevelEmbedded> SkillLevels { get; set; } = new MList<SkillLevelEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"Level {Id} ({MinSalary}€ - {MaxSalary}€)");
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
