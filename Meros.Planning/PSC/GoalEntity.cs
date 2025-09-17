using Meros.Project;
using Microsoft.SqlServer.Types;

namespace Meros.Planning.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectGoalEntity : Entity, IProjectScope
{
    [ImplementedBy(typeof(ProjectEntity), typeof(ProgramEntity), typeof(PortfolioEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    public Lite<ProjectGoalEntity>? Parent { get; set; }

    Lite<IProjectScope>? IProjectScope.Parent => Parent;

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [StringLengthValidator()]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? KeyResults { get; set; }

    public DateOnly? Deadline { get; set; }

    [ImplementedBy(typeof(MemberEntity), typeof(ExternalMemberEntity))]
    public Lite<IDomainMember>? AcceptedBy { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? OtherInformation { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"G.{RouteId}");


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class ProjectGoalOperation
{
    public static readonly ExecuteSymbol<ProjectGoalEntity> Save;
    public static readonly ExecuteSymbol<ProjectGoalEntity> CreateSibling;
    public static readonly ExecuteSymbol<ProjectGoalEntity> Move;
    public static readonly DeleteSymbol<ProjectGoalEntity> Delete;
}
