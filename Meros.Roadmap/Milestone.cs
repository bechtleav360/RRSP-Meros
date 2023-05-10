using Agile360.Working;
using Signum.Authorization;

namespace Agile360.ProMT;
[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class MilestoneEntity : Entity, ICanBeOrdered
{
    public Lite<ProjectEntity> Project { get; set; }

    [StringLengthValidator(Max = 150)]
    public string Name { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly TargetDate { get; set; }

    [StringLengthValidator(MultiLine =true)]
    public string? Description { get; set; }

    public Lite<UserEntity> Responsible { get; set; }

    public bool AddToRisk { get; set; }

    public Lite<RoadmapTopicEntity>? RoadmapTopic { get; set; }

    public Lite<MilestoneEntity>? PrerequisiteMilestone { get; set; }

    [StringLengthValidator(Max = 20)]
    [Format(FormatAttribute.Color)]
    public string? Color { get; set; }

    public int Order { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name} {TargetDate}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(TargetDate) && TargetDate <= StartDate)
            return ValidationMessage._0ShouldBeGreaterThan1.NiceToString(pi.NiceName(), NicePropertyName(() => StartDate));
        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class MilestoneOperation
{
    public static readonly ExecuteSymbol<MilestoneEntity> Save;
    public static readonly ExecuteSymbol<MilestoneEntity> AddToProjectStatusReport;
    public static readonly ExecuteSymbol<MilestoneEntity> ClearRoadmapTopic;
    public static readonly DeleteSymbol<MilestoneEntity> Delete;
}

public enum MilestoneMessage
{
    ThereIsNotAnyProjectStatusReportForThisProject,
}
