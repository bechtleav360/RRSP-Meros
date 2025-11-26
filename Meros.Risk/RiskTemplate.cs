using Meros.Project.Customers;
using Meros.Project;
using Signum.Word;

namespace Meros.Risk;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RiskTemplateEntity : Entity
{
    public Lite<IDomainEntity> Domain { get; set; }

    public Lite<CustomerEntity>? Customer { get; set; }

    public Lite<WordTemplateEntity> Template { get; set; }

    public Lite<WordTemplateEntity> OnlyPercentTemplate { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Domain} {Customer}");
}

[AutoInit]
public static class RiskTemplateOperation
{
    public static readonly ExecuteSymbol<RiskTemplateEntity> Save;
    public static readonly DeleteSymbol<RiskTemplateEntity> Delete;
}
