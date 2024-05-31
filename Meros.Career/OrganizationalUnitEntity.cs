using Signum.Authorization;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class OrganizationalUnitEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class OrganizationalUnitOperation
{
    public static readonly ExecuteSymbol<OrganizationalUnitEntity> Save;
    public static readonly DeleteSymbol<OrganizationalUnitEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class PracticeEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<UserEntity> Principal { get; set; }

    public Lite<UserEntity>? PracticeLead { get; set; }

    public Lite<OrganizationalUnitEntity> OrganizationalUnit { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<SkillEntity>> ImportantSkills { get; set; } = new MList<Lite<SkillEntity>>();

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Goals { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Tasks { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Technologies { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PracticeOperation
{
    public static readonly ExecuteSymbol<PracticeEntity> Save;
    public static readonly DeleteSymbol<PracticeEntity> Delete;
}
