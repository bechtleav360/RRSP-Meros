
namespace Meros.WorkLogs.Documents;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class SpecialResourceEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string AccountName { get; set; }

    public int ResourceNumber { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{AccountName} {ResourceNumber}" );
}

[AutoInit]
public static class SpecialResourceOperation
{
    public static readonly ExecuteSymbol<SpecialResourceEntity> Save;
    public static readonly DeleteSymbol<SpecialResourceEntity> Delete;
}
