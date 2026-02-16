using Meros.Project;
using Meros.Tasks;
using Signum.Authorization;

namespace Meros.PlanningProject.Base;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlanningRoleEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RoleUserEmbedded> Users { get; set; } = [];

    [Unit("PD")]
    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public decimal CapacityPerWeek { get; set; }

    [Unit("PD")]
    public decimal Allocated { get; private set; }
    
    [Unit("PD")]
    public decimal Unallocated { get; private set; }

    protected override void PreSaving(PreSavingContext ctx)
    {
        Allocated = Users.Sum(m => m.AllocatedCapacity);
        Unallocated = CapacityPerWeek - Allocated;

        base.PreSaving(ctx);
    }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(Users) && Users.Sum(m => m.AllocatedCapacity) > CapacityPerWeek)
            return PlanningRoleMessage.AllocatedCapacityCanNotBeMoreThanCapacityPerWeek.NiceToString();
        return base.PropertyValidation(pi);
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PlanningRoleOperation
{
    public static readonly ExecuteSymbol<PlanningRoleEntity> Save;
    public static readonly ExecuteSymbol<PlanningRoleEntity> UpdateDefaultWeeklyPlan;
    public static readonly DeleteSymbol<PlanningRoleEntity> Delete;
}

public class RoleUserEmbedded : EmbeddedEntity
{
    public Lite<UserEntity> User { get; set; }

    [Unit("PD"), NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public decimal AllocatedCapacity { get; set; }
}

public class UserWeeklyPlanModel : ModelEntity
{
    public Lite<UserEntity> User { get; set; }

    [Unit("PD")]
    public decimal Avialable { get; set; }

    [Unit("PD")]
    public decimal ThisProject { get; set; }

    [Unit("PD")]
    public decimal OtherProjects { get; set; }

    [Unit("PD")]
    public decimal Remained { get; set; }
}

public enum PlanningRoleMessage
{
    [Description("Requires at least {0} persons")]
    RequiresAtLeast0Persons,
    AllocatedCapacityOverwritesCapacityPerWeek,

    //MarkdownLine
    [Description("{0} is currently editable")]
    _0IsCurrentlyEditable,
    [Description("{0} is currently viewable only")]
    _0IsCurrentlyViewableOnly,
    ProjectPlanning,
    AllocatedCapacityCanNotBeMoreThanCapacityPerWeek,
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class DefaultWeeklyProjectPlanEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public Lite<ProjectEntity> Project { get; set; }

    public Lite<TaskLabelEntity>? Label { get; set; }

    [Unit("Hours"), NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public decimal Time { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} - {Project} {(Label != null ? Label.ToString()! : "")}: {Time} hours");
}

[AutoInit]
public static class DefaultWeeklyProjectPlanOperation
{
    public static readonly ExecuteSymbol<DefaultWeeklyProjectPlanEntity> Save;
    public static readonly DeleteSymbol<DefaultWeeklyProjectPlanEntity> Delete;
}
