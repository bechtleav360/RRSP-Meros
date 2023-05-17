using Meros.WorkLogs.Orders;
using Meros.Tasks;
using Microsoft.SqlServer.Types;

namespace Meros.WorkLogs.Scripts;

[EntityKind(EntityKind.Part, EntityData.Master)]
public class BillingRuleEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]
    public Lite<BillingScriptEntity> BillingScript { get; set; }

    public int Order { get; set; }

    [Description("if User Group")]
    public Lite<BillableUserGroupEntity>? IfUserGroup { get; set; }

    [Description("if Labels")]
    [NoRepeatValidator]
    public MList<Lite<LabelEntity>> IfLabels { get; set; } = new MList<Lite<LabelEntity>>();

    [Description("if Task")]
    public Lite<TaskEntity>? IfTask { get; set; }

    [Description("then Behaviour")]
    public BillableBehaviour ThenBehaviour { get; set; }

    [Description("then Order Position")]
    public Lite<OrderPositionEntity>? ThenOrderPosition { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{ThenBehaviour.NiceToString()} {ThenOrderPosition}");

    [Ignore]
    public SqlHierarchyId? IfTaskRoute;
}

[AllowUnathenticated]
public enum BillableBehaviour
{
    NotWorkable,
    Workable
}

public enum BillingRuleMessage
{
    Conditions,
    [Description("All the not-null conditions should be satisfied by a WorkLog (AND)")]
    AllTheNotNullConditionsShouldBeSatisfiedByAWorkLogAND,
    Result,
    Candidates,
    [Description("Applicable to (only conditions)")]
    ApplicableToOnlyConditions,
    [Description("Applicable to (conditions and priority)")]
    ApplicableToConditionsAndPriority,
    SaveChangesFirst,
    NoRuleFound
}

