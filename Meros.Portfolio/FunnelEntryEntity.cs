using Meros.Project;
using Meros.Project.Customers;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class FunnelEntryEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Customer { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public FunnelStatus Status { get; set; }

    public ProjectProgressType RiskAssessment { get; set; }

    public ProjectPriority Priority { get; set; }
    
    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class FunnelEntryOperation
{
    public static readonly ExecuteSymbol<FunnelEntryEntity> Save;
    public static readonly ExecuteSymbol<FunnelEntryEntity> MoveToProject;
    public static readonly DeleteSymbol<FunnelEntryEntity> Delete;
}

public enum FunnelStatus
{
    Discussions,
    Opportunity,
    Offer,
    Approved
}

public enum FunnelMessage
{
    [Description("Is not allowed on status {0}")]
    IsNotAllowedOnStatus0
}
