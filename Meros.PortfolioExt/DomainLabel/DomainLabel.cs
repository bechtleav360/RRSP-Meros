using Meros.Project;
using Meros.Tasks;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PortfolioExt.DomainLabel;
[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class DomainLabelEntity : Entity
{
    [StringLengthValidator(Min = 1, Max = 100)]
    [UniqueIndex]
    public string Name { get; set; }

    [StringLengthValidator(Min = 3, Max = 20)]
    [Format(FormatAttribute.Color)]
    public string? Color { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class DomainLabelOperation
{
    public static readonly ExecuteSymbol<DomainLabelEntity> Save;
    public static readonly DeleteSymbol<DomainLabelEntity> Delete;
}

public class DomainLabelLiteModel : ModelEntity
{
    public string Name { get; set; }
    public string? Color { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class DomainAssignedLabelEntity : Entity
{
    public Lite<IDomainEntity> Domain { get; set; }
    public Lite<DomainLabelEntity> Label { get; set; }
}

[AutoInit]
public static class DomainAssignedLabelOperation
{
    public static readonly ExecuteSymbol<DomainAssignedLabelEntity> Save;
    public static readonly DeleteSymbol<DomainAssignedLabelEntity> Delete;
    public static readonly ExecuteSymbol<IDomainEntity> AssignLabel;
    public static readonly ExecuteSymbol<IDomainEntity> RemoveLabel;
}

[EntityKind(EntityKind.System, EntityData.Transactional)]
public class DomainAssignedLabelByParentEntity : Entity
{
    public Lite<IDomainEntity> Parent { get; set; }
    public Lite<IDomainEntity> Child { get; set; }
    public Lite<DomainLabelEntity> Label { get; set; }
}

[AutoInit]
public static class DomainAssignedLabelByParentOperation
{
    public static readonly ExecuteSymbol<IDomainEntity> AssignLabelByParent;
    public static readonly ExecuteSymbol<IDomainEntity> RemoveLabelByParent;
}

public enum DomainLabelMessage
{
    ParentDomainIsNotSet,
    SelectLabel,
    [Description("Select a label to remove from '{0}':")]
    SelectLabelToRemoveFrom0,
    NoAssignedParentLabels,
    ParentLabels,
    NoAssignedLabels,
    LabelsByParents,
    Labels,
    AllLabels,
    LabelsToolTip,
}
