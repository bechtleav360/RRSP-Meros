using Meros.Project.Customers;
using Meros.Project;
using Signum.Word;

namespace Meros.Risk;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectRiskTemplateEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    public Lite<CustomerEntity>? Customer { get; set; }

    public Lite<WordTemplateEntity> Template { get; set; }

    public Lite<WordTemplateEntity> OnlyPercentTemplate { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Customer} {Project}");
}

[AutoInit]
public static class ProjectRiskTemplateOperation
{
    public static readonly ExecuteSymbol<ProjectRiskTemplateEntity> Save;
    public static readonly DeleteSymbol<ProjectRiskTemplateEntity> Delete;
}
