using Meros.Project;
using Meros.Project.Customers;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PotentialProjectEntity : Entity
{
    public Lite<CustomerEntity> Customer { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public ProjectProgressType RiskAssessment { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PotentialProjectOperation
{
    public static readonly ExecuteSymbol<PotentialProjectEntity> Save;
    public static readonly DeleteSymbol<PotentialProjectEntity> Delete;
}

public enum ProjectStatus
{
    Discussions,
    Opportunity,
    Offer,
    Approved
}
