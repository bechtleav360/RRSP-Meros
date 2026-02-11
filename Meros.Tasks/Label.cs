using Meros.Project;
using Signum.Authorization;

namespace Meros.Tasks;

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class LabelEntity : Entity
{
    [StringLengthValidator(Min = 1, Max = 300)]
    public string Name { get; set; }

    [UniqueIndex]
    public Guid? TfsLegacyId { get; set; }
    
    public string? JiraLegacyId { get; set; }

    [StringLengthValidator(Min = 3, Max = 20)]
    [Format(FormatAttribute.Color)]
    public string? Color { get; set; }

    public Lite<IDomainEntity> Domain { get; set; }

    public LabelTypeEntity? Type { get; set; }

    public LabelState State { get; set; }

    public DateOnly? SprintStart { get; set; }

    public DateOnly? SprintEnd { get; set; }

    public bool ForPlanning { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public class LabelLiteModel : ModelEntity
{
    [StringLengthValidator(Min = 1, Max = 300)]
    public string Name { get; set; }

    [StringLengthValidator(Min = 3, Max = 100)]
    public string? Color { get; set; }

    public LabelTypeEntity? Type { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public enum LabelMessage
{
    [Description("Setting the Type groups labels together in a DropDownList")]
    SettingTheTypeGroupsLabelsTogetherInADropDownList,
    [Description("Warning! No DropDownList for {0} in the Task / Board, because is not set in project configuration")]
    WarningNoDropDownFor0InTheTaskBoardCheckProjectConfiguration,
    [Description("Controls the DropDownList that will be shown in the Task / Board")]
    ControlsTheDropDownListsThatWillBeShownInATaskBoard,
    ParentDomainIsNotSet,
    [Description("Select a label from parent domain '{0}' to assign to '{1}':")]
    SelectLabelFromParentDomain0ToAssignTo1,
    [Description("Select a label to remove from '{0}':")]
    SelectLabelToRemoveFrom0,
    [Description("No assigned parent labels")]
    NoAssignedParentLabels,
    [Description("Parent Labels")]
    ParentLabels,
}


[AutoInit]
public static class LabelOperation
{
    public static readonly ExecuteSymbol<LabelEntity> Save;
    public static ExecuteSymbol<LabelEntity> Discard;
    public static ExecuteSymbol<LabelEntity> Reactivate;
    public static readonly DeleteSymbol<LabelEntity> DeleteWithAlternative;
    public static readonly DeleteSymbol<LabelEntity> Delete;
}

public enum LabelState
{
    Active,
    Discarded,
}

[EntityKind(EntityKind.String, EntityData.Master, IsLowPopulation = true)]
public class LabelTypeEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [UniqueIndex]
    public LabelKind? Kind { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public enum LabelKind
{
    Team,
    Iteration,
    TaskType,
    Billable
}

[AutoInit]
public static class LabelTypeOperation
{
    public static readonly ExecuteSymbol<LabelTypeEntity> Save;
    public static readonly DeleteSymbol<LabelTypeEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class TeamMemberEntity : Entity
{
    public LabelEntity Team { get; set; }

    public Lite<UserEntity> User { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Team))
        {
            if (Team.Type?.Kind != LabelKind.Team)
                return $"{pi.NiceName()} should be a {typeof(LabelEntity).NiceName()} of type {LabelKind.Team.NiceToString()}";
        }

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class TeamMemberOperation
{
    public static readonly ExecuteSymbol<TeamMemberEntity> Save;
    public static readonly DeleteSymbol<TeamMemberEntity> Delete;
}

[EntityKind(EntityKind.System, EntityData.Transactional)]
public class ChildDomainLabelEntity : Entity
{
    public Lite<IDomainEntity> Parent { get; set; }
    public Lite<IDomainEntity> Child { get; set; }

    public Lite<LabelEntity> Label { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Label} - {Child}");
}

[AutoInit]
public static class ChildDomainLabelOperation
{
    public static readonly ExecuteSymbol<IDomainEntity> AssignToParentLabel;
    public static readonly ExecuteSymbol<IDomainEntity> RemoveAssignedLabel;
}
