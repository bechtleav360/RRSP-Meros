using Meros.Project;
using Microsoft.SqlServer.Types;

namespace Meros.PlanningProject.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class DeliverableEntity : Entity, IProjectScope
{
    public Lite<IDomainEntity> Domain { get; set; }

    public Lite<DeliverableEntity>? Parent { get; set; }

    Lite<IProjectScope>? IProjectScope.Parent => Parent;

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [StringLengthValidator(), XmlStringValidator]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? Description { get; set; }

    [ImplementedBy(typeof(MemberEntity), typeof(ExternalMemberEntity))]
    public Lite<IDomainMember>? Owner { get; set; }

    [StringLengthValidator(MultiLine = true), XmlStringValidator]
    public string? OtherInformation { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"D.{RouteId}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class DeliverableOperation
{
    public static readonly ExecuteSymbol<DeliverableEntity> Save;
    public static readonly ExecuteSymbol<DeliverableEntity> CreateSibling;
    public static readonly ExecuteSymbol<DeliverableEntity> Move;
    public static readonly DeleteSymbol<DeliverableEntity> Delete;
}
