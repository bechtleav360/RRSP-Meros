using Meros.Project;
using Microsoft.SqlServer.Types;

namespace Meros.Planning.WBS;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class WBSItemEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? Code { get; internal set; }

    [StringLengthValidator(Max = 100)]
    public string DeliveryItem { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? Description { get; set; }

    public int? Estimate { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal? Uncertainty { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? SkillOrArea { get; set; }

    public bool IsRoadmap { get; set; }

    public bool IsEpic { get; set; }

    public bool IsBookable { get; set; }

    public Lite<WBSItemEntity>? Parent { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Code} {DeliveryItem}");
}

[AutoInit]
public static class WBSItemOperation
{
    public static readonly ExecuteSymbol<WBSItemEntity> Save;
    public static readonly DeleteSymbol<WBSItemEntity> Delete;
}

public class WBSModel : ModelEntity
{
    public Lite<ProjectEntity> Project { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<WBSItemEntity> WBSItems { get; set; } = new MList<WBSItemEntity>();
}

public enum WBSMessage
{
    WorkBreakdownStructure,
    Code,
    TableEditor,
    VisualEditor,
    Save,
    Delete,
    [Description("Please confirm you want to delete node {0} with all sub nodes.")]
    PleaseConfirmYouWantToDeleteNode0WithAllSubNodes
}

[InTypeScript(true)]
public enum NewItemPosition
{
    SiblingBefore,
    SiblingAfter,
    Child
}
