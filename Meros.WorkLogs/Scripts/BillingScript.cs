using Meros.Project;
using Meros.Tasks;
using Signum.Authorization;

namespace Meros.WorkLogs.Scripts;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class BillingScriptEntity : Entity
{   
    public Lite<IDomainEntity> Domain { get; set; }

    [Ignore, QueryableProperty] //virtual Mlist
    [PreserveOrder, NoRepeatValidator]
    public MList<BillingRuleEntity> BillingRules { get; set; } = new MList<BillingRuleEntity>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{this.GetType().NiceName()}");   
}

[AutoInit]
public static class BillingScriptOperation
{
    public static readonly ExecuteSymbol<BillingScriptEntity> Save;
}

public class BillingRuleEvalEmbedded : EmbeddedEntity
{
    public Lite<UserEntity> User { get; set; }

    public Lite<TaskEntity> Task { get; set; }
}

public class BillingRuleEvalModel : ModelEntity
{
    public BillingRuleEvalEmbedded? Test { get; set; }
}

public enum BillingScriptMessage
{
    LabelDoesNotMatch,
    UserGroupDoesNotMatch,
    TaskDoesNotMatch,
    InheritedLabels,
    TaskAncestors,
    BelongingUserGroups,
    TableMode,
    ScriptMode,
    FindCandidateWorklogs,
    Matches,
    MatchesBecauseOfAncestor,
    DoesNotMatch,
    [Description("{0} matches")]
    _0Matches,
    [Description("{0} matches because of ancestor")]
    _0MatchesBecauseOfAncestor,
    [Description("{0} does not match")]
    _0DoesNotMatch,
    [Description("This rule is not reachable because a previous rule is always true")]
    ThisRuleIsNotReachableBecauseAPreviousRuleIsAlwaysTrue
}

