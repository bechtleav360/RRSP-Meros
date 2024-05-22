namespace Meros.Career;

[EntityKind(EntityKind.String, EntityData.Master)]
public class SkillsetEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [NumberBetweenValidator(1, 10)]
    public int Level { get; set; }

    public Lite<OrganizationalUnitEntity> OrganizationalUnit { get; set; }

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
public static class SkillsetOperation
{
    public static readonly ExecuteSymbol<SkillsetEntity> Save;
    public static readonly DeleteSymbol<SkillsetEntity> Delete;
}
