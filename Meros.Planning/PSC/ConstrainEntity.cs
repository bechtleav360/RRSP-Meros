using Meros.Project;
using Meros.Protocol;
using Meros.Risk;
using Microsoft.SqlServer.Types;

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

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"C.{Number}");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Number} {Title}");
}

[AutoInit]
public static class ProjectConstrainOperation
{
    public static readonly ExecuteSymbol<ProjectConstrainEntity> Save;
    public static readonly DeleteSymbol<ProjectConstrainEntity> Delete;
}

