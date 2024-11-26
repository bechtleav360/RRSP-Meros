using Meros.Project;

namespace Meros.Planning.WorkPackage;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class WorkPackageConfigurationEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Project { get; set; }

    public int WorkingDaysPerWeek { get; set; } = 5;
    public int WeeksPerSprint { get; set; } = 3; 
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    
    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal PlanTolerance { get; set; } = 0.2M;

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal RiskDrivenEffortWeight { get; set; } = 0.5M;

    public bool HideWeekNumber { get; set; } = true;
    
    public bool HidePastSprints { get; set; } = true;

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Project}");
}

[AutoInit]
public static class WorkPackageConfigurationOperation
{
    public static readonly ConstructSymbol<WorkPackageConfigurationEntity>.Simple Create;
    public static readonly ExecuteSymbol<WorkPackageConfigurationEntity> Save;
    public static readonly DeleteSymbol<WorkPackageConfigurationEntity> Delete;
}
