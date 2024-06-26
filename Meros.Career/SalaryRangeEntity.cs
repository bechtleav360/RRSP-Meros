namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class PositionEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    public Lite<CarrerPathEntity> CarrerPath { get; set; }

    public SalaryRangeEntity SalaryRange { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name} (Level {SalaryRange.Level})");
}

[AutoInit]
public static class PositionOperation
{
    public static readonly ExecuteSymbol<PositionEntity> Save;
    public static readonly DeleteSymbol<PositionEntity> Delete;
}

[EntityKind(EntityKind.String, EntityData.Master)]
public class CarrerPathEntity : Entity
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
public static class CarrerPathOperation
{
    public static readonly ExecuteSymbol<CarrerPathEntity> Save;
    public static readonly ExecuteSymbol<CarrerPathEntity> RegeneratePositions;
    public static readonly DeleteSymbol<CarrerPathEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master, IsLowPopulation = true)]
public class SalaryRangeEntity : Entity
{
    [UniqueIndex]
    [NumberBetweenValidator(1, 10)]
    public int Level { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Leadership { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Mentoring { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Qualifications { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Communications { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? EmotionalIntelligence { get; set; }

    [Unit("€/Year")]
    public decimal MinSalary { get; set; }

    [Unit("€/Year")]
    public decimal MaxSalary { get; set; }

    [StringLengthValidator(Max = 100)]
    public string PositionNamePattern { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"Level {Level} ({MinSalary}€ - {MaxSalary}€)");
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
