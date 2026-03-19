using Meros.Project;
using Signum.Authorization;

namespace Meros.Tasks;

[EntityKind(EntityKind.Main, EntityData.Master, RequiresSaveOperation = false)]
public class ColumnEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)] 
    public Lite<BoardEntity> Board { get; set; }

    [StringLengthValidator(Min = 2, Max = 100), XmlStringValidator]    
    public string Name { get; set; }

    public TaskState TaskState { get; set; }

    public int Order { get; set; }

    [UniqueIndex]
    public Guid? TfsLegacyId { get; set; }

    [UniqueIndex]
    public string? JiraLegacyId { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? LegacyWorkItemType { get; set; }

    [Unit("days"), Description("Archive (done) tasks older than")]
    public int? ArchiveTasksOlderThan { get; set; }

    public bool AssignedToMandatory { get; set; }

    public Lite<UserEntity>? AutomaticallyAssignTo { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(TaskState) )
        {
            if(TaskState == TaskState.ArchivedDone)
                return ValidationMessage._0IsNotAllowed.NiceToString(TaskState.ArchivedDone.NiceToString());
            else if (TaskState == TaskState.Rejected)
                return ValidationMessage._0IsNotAllowed.NiceToString(TaskState.Rejected.NiceToString());
        }

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class ColumnOperation
{
    public static readonly ExecuteSymbol<ColumnEntity> Save;
    public static readonly ExecuteSymbol<ColumnEntity> ArchiveAllTasks;
    public static readonly DeleteSymbol<ColumnEntity> Delete;
}

