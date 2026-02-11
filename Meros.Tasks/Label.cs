using Meros.Project;
using Signum.Authorization;

namespace Meros.Tasks;

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class TaskLabelEntity : Entity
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

    public TaskLabelTypeEntity? Type { get; set; }

    public TaskLabelState State { get; set; }

    public DateOnly? SprintStart { get; set; }

    public DateOnly? SprintEnd { get; set; }

    public bool ForPlanning { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public class TaskLabelLiteModel : ModelEntity
{
    [StringLengthValidator(Min = 1, Max = 300)]
    public string Name { get; set; }

    [StringLengthValidator(Min = 3, Max = 100)]
    public string? Color { get; set; }

    public TaskLabelTypeEntity? Type { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public enum TaskLabelMessage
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
public static class TaskLabelOperation
{
    public static readonly ExecuteSymbol<TaskLabelEntity> Save;
    public static ExecuteSymbol<TaskLabelEntity> Discard;
    public static ExecuteSymbol<TaskLabelEntity> Reactivate;
    public static readonly DeleteSymbol<TaskLabelEntity> DeleteWithAlternative;
    public static readonly DeleteSymbol<TaskLabelEntity> Delete;
}

public enum TaskLabelState
{
    Active,
    Discarded,
}

[EntityKind(EntityKind.String, EntityData.Master, IsLowPopulation = true)]
public class TaskLabelTypeEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [UniqueIndex]
    public TaskLabelKind? Kind { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public enum TaskLabelKind
{
    Team,
    Iteration,
    TaskType,
    Billable
}

[AutoInit]
public static class TaskLabelTypeOperation
{
    public static readonly ExecuteSymbol<TaskLabelTypeEntity> Save;
    public static readonly DeleteSymbol<TaskLabelTypeEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class TeamMemberEntity : Entity
{
    public TaskLabelEntity Team { get; set; }

    public Lite<UserEntity> User { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Team))
        {
            if (Team.Type?.Kind != TaskLabelKind.Team)
                return $"{pi.NiceName()} should be a {typeof(TaskLabelEntity).NiceName()} of type {TaskLabelKind.Team.NiceToString()}";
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

    public Lite<TaskLabelEntity> Label { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Label} - {Child}");
}

[AutoInit]
public static class ChildDomainLabelOperation
{
    public static readonly ExecuteSymbol<IDomainEntity> AssignToParentLabel;
    public static readonly ExecuteSymbol<IDomainEntity> RemoveAssignedLabel;
}
