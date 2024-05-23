namespace Meros.Career;

[EntityKind(EntityKind.String, EntityData.Master)]
public class PositionEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Description { get; set; }

    public Lite<PracticeEntity> Practice { get; set; }

    public Lite<SalaryRangeEntity> SalaryRange { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PositionOperation
{
    public static readonly ExecuteSymbol<PositionEntity> Save;
    public static readonly DeleteSymbol<PositionEntity> Delete;
}

[EntityKind(EntityKind.String, EntityData.Master)]
public class SalaryRangeEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [NumberBetweenValidator(1, 10)]
    public int Level { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Leadership { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Mentoring { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Qualifications { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Communications { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string EmotionalIntelligence { get; set; }

    [Unit("€/Year")]
    public decimal MinSalary { get; set; }

    [Unit("€/Year")]
    public decimal MaxSalary { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class SalaryRangeOperation
{
    public static readonly ExecuteSymbol<SalaryRangeEntity> Save;
    public static readonly DeleteSymbol<SalaryRangeEntity> Delete;
}
