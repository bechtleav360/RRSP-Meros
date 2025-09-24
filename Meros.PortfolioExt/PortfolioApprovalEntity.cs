using Meros.Project;
using Signum.Authorization;

namespace Meros.PortfolioExt;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PortfolioApprovalEntity : Entity
{
    public DateTime Date { get; set; } = Clock.Now;

    public PortfolioApprovalState State { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<UserEntity> Participants { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<PortfolioApprovalDetailEmbedded> InitiationRequests { get; set; } = [];

    [StringLengthValidator(MultiLine =true)]
    public string? Description { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{typeof(PortfolioApprovalEntity).NiceName()} {Date.ToShortDateString()}");
}

[AutoInit]
public static class PortfolioApprovalOperation
{
    public static readonly ExecuteSymbol<PortfolioApprovalEntity> Save;
    public static readonly ExecuteSymbol<PortfolioApprovalEntity> FinishApproval;
    public static readonly DeleteSymbol<PortfolioApprovalEntity> Delete;
}

public class PortfolioApprovalDetailEmbedded : EmbeddedEntity
{
    public Lite<InitiationRequestEntity> InitiationRequest { get; set; }

    public Lite<PortfolioEntity> Portfolio { get; set; }
}

public enum PortfolioApprovalState
{
    Open,
    Finished
}

public enum PortfolioApprovalMessage
{
    [Description("All projects should be approved, declined or suspended!")]
    AllInitiationRequestsShouldBeApprovedDeclinedOrSuspended,
    InitiationRequestsListIsEmpty
}
