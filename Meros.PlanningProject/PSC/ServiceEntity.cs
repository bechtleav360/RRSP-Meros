using Meros.Planning.Base;
using Meros.Project;
using Microsoft.SqlServer.Types;
using Signum.Authorization;

namespace Meros.Planning.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ServiceEntity : Entity, IProjectScope
{
    [ImplementedBy(typeof(ProjectEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    public Lite<ServiceEntity>? Parent { get; set; }

    Lite<IProjectScope>? IProjectScope.Parent => Parent;

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [StringLengthValidator()]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    public Lite<PlanningRoleEntity>? AssignedTo{ get; set; }

    [Unit("PD")]
    public int? Estimation { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? OtherInformation { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"S.{RouteId}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class ServiceOperation
{
    public static readonly ExecuteSymbol<ServiceEntity> Save;
    public static readonly ExecuteSymbol<IDomainEntity> ImportServiceTemplate;
    public static readonly ExecuteSymbol<ServiceEntity> CreateSibling;
    public static readonly ExecuteSymbol<ServiceEntity> Move;
    public static readonly DeleteSymbol<ServiceEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ServiceTemplateEntity : Entity, IProjectScope
{
    [ImplementedBy(typeof(ProjectEntity))]
    public Lite<IDomainEntity>? Domain { get; set; }

    public Lite<ServiceTemplateEntity>? Parent { get; set; }
    Lite<IProjectScope>? IProjectScope.Parent => Parent;

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [StringLengthValidator()]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [Unit("PD")]
    public int? Estimation { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? OtherInformation { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"ST.{RouteId}");


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class ServiceTemplateOperation
{
    public static readonly ExecuteSymbol<ServiceTemplateEntity> Save;
    public static readonly ExecuteSymbol<ServiceTemplateEntity> CreateSibling;
    public static readonly ExecuteSymbol<ServiceTemplateEntity> Move;
    public static readonly DeleteSymbol<ServiceTemplateEntity> Delete;
}

public class ServiceEstimationModel : ModelEntity
{
    [ImplementedBy(typeof(ProgramEntity), typeof(ProjectEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public decimal NumberOfWeeks { get; set; }
    [Unit("Hrs")]
    public decimal HoursPerWeek { get; set; }
    [Unit("PD")]
    public int TotalValue{ get; set; }
}

public enum ServiceMessage
{
    CalculateEstimation
}

