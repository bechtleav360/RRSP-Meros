using Meros.Project.Portfolio;
using Signum.Authorization;
using Signum.Dashboard;

namespace Meros.Project.Program;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class ProgramEntity : Entity, IDomainEntity
{
    [UniqueIndex]
    [StringLengthValidator(Min = 3, Max = 100), XmlStringValidator]
    public string Name { get; set; }

    public Lite<UserEntity>? Manager { get; set; }

    public DomainState State { get; set; }

    public ProjectPhase? Phase { get; set; }

    public DateOnly? PlannedStartDate { get; set; }

    public DateOnly? PlannedEndDate { get; set; }

    public Lite<PortfolioEntity>? Portfolio { get; set; }

    public decimal AverageDailyRate { get; set; }
    
    public Lite<DashboardEntity>? DefaultDashboard { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    protected override bool IsPropertyReadonly(PropertyInfo pi)
    {
        if (pi.Name == nameof(Portfolio))
            return true;

        return base.IsPropertyReadonly(pi);
    }
}

[AutoInit]
public static class ProgramOperation
{
    public static readonly ConstructSymbol<ProgramEntity>.Simple Create;
    public static readonly ExecuteSymbol<ProgramEntity> Archive;
    public static readonly ExecuteSymbol<ProgramEntity> Reactivate;
    public static readonly ExecuteSymbol<ProgramEntity> Save;
    public static readonly ExecuteSymbol<ProgramEntity> DetachFromParent;
    public static readonly DeleteSymbol<ProgramEntity> Delete;
}

public enum ProgramMessage
{
    ActivePrograms,
    [Description("Cannot archive {0} because it has active projects")]
    CannotArchive0BecauseItHasActiveProjects
}
