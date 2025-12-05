using Signum.Authorization;

namespace Meros.PortfolioExt.InitiationRequest;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class InitiationRequestGlobalConfigurationEntity : Entity
{
    [UniqueIndex]
    public bool Unique { get; private set; } = true;

    [Ignore, QueryableProperty]
    [PreserveOrder, NoRepeatValidator]
    public MList<PortfolioEvaluationDimensionEntity> EvaluationDimensions { get; set; } = [];


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => typeof(InitiationRequestGlobalConfigurationEntity).NiceName());
}

[AutoInit]
public static class PortfolioGlobalConfigurationOperation
{
    public static readonly ExecuteSymbol<InitiationRequestGlobalConfigurationEntity> Save;
}
