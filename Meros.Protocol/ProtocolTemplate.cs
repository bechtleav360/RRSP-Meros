using Meros.Project.Customers;
using Meros.Project;
using Signum.Word;

namespace Meros.Protocol;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class ProtocolTemplateEntity : Entity
{
    public Lite<ProjectEntity> Domain { get; set; }

    public Lite<CustomerEntity>? Customer { get; set; }

    public Lite<WordTemplateEntity> Template { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Domain} {Customer}");
}

[AutoInit]
public static class ProtocolTemplateOperation
{
    public static readonly ExecuteSymbol<ProtocolTemplateEntity> Save;
    public static readonly DeleteSymbol<ProtocolTemplateEntity> Delete;
}
