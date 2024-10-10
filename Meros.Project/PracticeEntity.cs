namespace Meros.Project;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PracticeEntity : Entity
{
    public OrganizationalUnit OrganizationalUnit { get; set; }

    [StringLengthValidator(Max = 20)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 100)]
    public string LongName { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PracticeOperation
{
    public static readonly ExecuteSymbol<PracticeEntity> Save;
    public static readonly DeleteSymbol<PracticeEntity> Delete;
}

public enum OrganizationalUnit
{
    Dev,
    Biz,
    Ops
}
