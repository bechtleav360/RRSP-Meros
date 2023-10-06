using Meros.Project.Customers;
using Meros.Project;
using Signum.Word;

namespace Meros.Protocol;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class ProjectProtocolTemplateEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    public Lite<CustomerEntity>? Customer { get; set; }

    public Lite<WordTemplateEntity> Template { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Customer} {Project}");
}

[AutoInit]
public static class ProjectProtocolTemplateOperation
{
    public static readonly ExecuteSymbol<ProjectProtocolTemplateEntity> Save;
    public static readonly DeleteSymbol<ProjectProtocolTemplateEntity> Delete;
}
