using Meros.Planning.Base;
using Meros.Planning.PSC;

namespace Meros.Planning;


public class TaskPlanningMixin : MixinEntity
{
    TaskPlanningMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectRequirementEntity> Requirements { get; set; } = [];

    [Unit("PD")]
    public decimal? MinimumEffort { get; set; }

    [Unit("PD")]
    public decimal? RiskDerivenEffort { get; set; }

    [Unit("PD")]
    public decimal? PlannedEffort { get; internal set; }

    public Lite<PlanningRoleEntity>? AssignedRole { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectDeliverableEntity> Deliverables { get; set; } = [];

    protected override void PreSaving(PreSavingContext ctx)
    {
        if (MinimumEffort.HasValue && RiskDerivenEffort.HasValue)
        {
            PlannedEffort = (MinimumEffort.Value + RiskDerivenEffort.Value) / 2;
        }
        else
            PlannedEffort = null;

        base.PreSaving(ctx);
    }
}
