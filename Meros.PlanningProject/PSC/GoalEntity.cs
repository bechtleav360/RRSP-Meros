using Meros.Project;
using Microsoft.SqlServer.Types;

namespace Meros.PlanningProject.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class GoalEntity : Entity, IProjectScope
{
    public Lite<IDomainEntity> Domain { get; set; }

    public Lite<GoalEntity>? Parent { get; set; }

    Lite<IProjectScope>? IProjectScope.Parent => Parent;

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [StringLengthValidator(), XmlStringValidator]
    public string Title { get; set; }

    [Format("p"), DecimalsValidator(4)]
    public decimal Progress { get; set; }

    public Lite<GoalEntity>? AppliesTo { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? KeyResults { get; set; }

    public DateOnly? Deadline { get; set; }

    [ImplementedBy(typeof(MemberEntity), typeof(ExternalMemberEntity))]
    public Lite<IDomainMember>? AcceptedBy { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? OtherInformation { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"G.{RouteId}");


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class GoalOperation
{
    public static readonly ExecuteSymbol<GoalEntity> Save;
    public static readonly ExecuteSymbol<GoalEntity> CreateSibling;
    public static readonly ExecuteSymbol<GoalEntity> Move;
    public static readonly DeleteSymbol<GoalEntity> Delete;
}

public enum GoalMessage
{
    UpdatingByGoals,
    CompletedGoals,
    Progress,
    CompletedGoalsCount
}
