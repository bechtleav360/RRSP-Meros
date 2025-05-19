using Meros.Project;
using Meros.Project.Customers;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class FunnelEntryEntity : Entity
{
    public Lite<CustomerEntity> Customer { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public ProjectState Status { get; set; }

    public ProjectProgressType RiskAssessment { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PotentialProjectOperation
{
    public static readonly ExecuteSymbol<FunnelEntryEntity> Save;
    public static readonly DeleteSymbol<FunnelEntryEntity> Delete;
}

public enum FunnelStatus
{
    Discussions,
    Opportunity,
    Offer,
    Approved
}
