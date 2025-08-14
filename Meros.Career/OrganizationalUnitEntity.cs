using Signum.Authorization;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class OrganizationalUnitEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> Principals { get; set; } = new MList<Lite<UserEntity>>();

    public int Order { get; set; }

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
    public string ShortName { get; set; }

    [StringLengthValidator(Max = 100)]
    public string FullName { get; set; }

    public int Order { get; set; }

    public Lite<UserEntity>? PrincipalForNotifications { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> PracticeLeads { get; set; } = new MList<Lite<UserEntity>>();

    public Lite<OrganizationalUnitEntity> OrganizationalUnit { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Goals { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Tasks { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Technologies { get; set; }

    public PracticeState State { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => ShortName);
}


public enum PracticeState
{
    [Ignore]
    New = -1,
    Active,
    Deactivated
}

[AutoInit]
public static class PracticeOperation
{
    public static readonly ExecuteSymbol<PracticeEntity> Save;
    public static ExecuteSymbol<PracticeEntity> Reactivate;
    public static ExecuteSymbol<PracticeEntity> Deactivate;
    public static readonly DeleteSymbol<PracticeEntity> Delete;
}
