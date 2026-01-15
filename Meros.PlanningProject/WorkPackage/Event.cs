using Meros.Project;

namespace Meros.PlanningProject.WorkPackage;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class EventEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    public DateOnly Date { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 20)]
    [Format(FormatAttribute.Color)]
    public string? Color { get; set; }

    [StringLengthValidator(Max = 200, MultiLine =true)]
    public string? Description { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name} {EventMessage.At.NiceToString()} {Date.ToShortDateString()}");
}

[AutoInit]
public static class EventOperation
{
    public static readonly ExecuteSymbol<EventEntity> Save;
    public static readonly DeleteSymbol<EventEntity> Delete;
}

public enum EventMessage
{
    [Description("at")]
    At,
}
