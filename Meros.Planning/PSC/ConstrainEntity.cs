using Meros.Project;
using Meros.Protocol;
using Meros.Risk;
using Meros.Roadmap;
using Meros.Tasks;
using Microsoft.SqlServer.Types;
using Signum.Utilities.Reflection;

namespace Meros.Planning.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectConstrainEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    public int? Number { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [ImplementedBy(typeof(ProjectMemberEntity), typeof(ExternalProjectMemberEntity))]
    public Lite<IProjectMember>? Owner { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? OtherInformaiton { get; set; }

    public bool IsEvent { get; set; }

    public DateOnly? EventDate { get; set; }

    public Lite<EventEntity>? Event  { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"C.{Number}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Number} {Title}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(EventDate) && IsEvent && EventDate == null)
            return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(pi.Name, ReflectionTools.GetPropertyInfo((ProjectConstrainEntity pc) => pc.IsEvent).NiceName());

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class ProjectConstrainOperation
{
    public static readonly ExecuteSymbol<ProjectConstrainEntity> Save;
    public static readonly DeleteSymbol<ProjectConstrainEntity> Delete;
}

