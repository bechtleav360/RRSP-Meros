using Signum.Security;

namespace Meros.Project;

[EntityKind(EntityKind.Main, EntityData.Transactional, IsLowPopulation = true)]
public class OrganizationalUnitEntity : Entity
{
    [StringLengthValidator(Max = 100), XmlStringValidator]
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

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PracticeEntity : Entity
{
    public OrganizationalUnitEntity OrganizationalUnit { get; set; }

    [StringLengthValidator(Max = 20), XmlStringValidator]
    public string Name { get; set; }

    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string LongName { get; set; }

    public static int? CurrentId
    {
        get
        {
            var p = UserHolder.Current?.GetClaim("Practice");
            return p is null ? null :  Decimal.ToInt32((decimal)p);
        }
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PracticeOperation
{
    public static readonly ExecuteSymbol<PracticeEntity> Save;
    public static readonly DeleteSymbol<PracticeEntity> Delete;
}
