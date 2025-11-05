using Meros.Planning.WorkPackage;
using Meros.Project;
using Meros.Protocol;
using Meros.Risk;
using Meros.Tasks;
using Microsoft.SqlServer.Types;
using Signum.Utilities.Reflection;

namespace Meros.Planning.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ConstraintEntity : Entity, IProjectScope
{
    [ImplementedBy(typeof(ProjectEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    public Lite<ConstraintEntity>? Parent { get; set; }

    Lite<IProjectScope>? IProjectScope.Parent => Parent;

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    [StringLengthValidator()]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [ImplementedBy(typeof(MemberEntity), typeof(ExternalMemberEntity))]
    public Lite<IDomainMember>? Owner { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? OtherInformation { get; set; }

    public bool IsEvent { get; set; }

    public DateOnly? EventDate { get; set; }

    public Lite<EventEntity>? Event  { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"C.{RouteId}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(EventDate) && IsEvent && EventDate == null)
            return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(pi.Name, ReflectionTools.GetPropertyInfo((ConstraintEntity pc) => pc.IsEvent).NiceName());

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class ConstraintOperation
{
    public static readonly ExecuteSymbol<ConstraintEntity> Save;
    public static readonly ExecuteSymbol<ConstraintEntity> CreateSibling;
    public static readonly ExecuteSymbol<ConstraintEntity> Move;
    public static readonly DeleteSymbol<ConstraintEntity> Delete;
}

