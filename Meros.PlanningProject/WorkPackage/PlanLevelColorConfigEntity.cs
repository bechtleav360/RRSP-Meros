namespace Meros.PlanningProject.WorkPackage;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class PlanLevelColorConfigEntity : Entity
{
    [UniqueIndex]
    public PlanLevel Level { get; internal set; }

    [StringLengthValidator(Max = 7)]
    public string ColorHex { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Level.ToString());
}

[AutoInit]
public static class PlanLevelColorConfigOperation
{
    public static readonly ExecuteSymbol<PlanLevelColorConfigEntity> Save;
}

public enum PlanLevel
{
    OrganizationalPortfolio,
    Portfolio,
    Program,
    Project,
    Epic,
    UseCase,
    Task,
    SubTask
}
