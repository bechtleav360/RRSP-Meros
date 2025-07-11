using Signum.Authorization;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PortfolioGlobalConfigurationEntity : Entity
{
    [UniqueIndex]
    public bool Unique { get; private set; } = true;

    [PreserveOrder, NoRepeatValidator]
    public MList<PortfolioDirectingGroupMemberEmbedded> DirectingGroupMembers { get; set; } = [];

    [Ignore, QueryableProperty]
    [PreserveOrder, NoRepeatValidator]
    public MList<PortfolioEvaluationDimensionEntity> EvaluationDimensions { get; set; } = [];


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => typeof(PortfolioGlobalConfigurationEntity).NiceName());
}

public class PortfolioDirectingGroupMemberEmbedded : EmbeddedEntity
{
    [UniqueIndex]
    public Lite<UserEntity> Member { get; set; }

    public bool IsChair { get; set; }
}

[AutoInit]
public static class PortfolioGlobalConfigurationOperation
{
    public static readonly ExecuteSymbol<PortfolioGlobalConfigurationEntity> Save;
}
