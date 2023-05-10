using Agile360.Working;
using Signum.Authorization;

namespace Agile360.ProMT;
[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlanningGroupEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<ProjectEntity>> Projects { get; set; } = new MList<Lite<ProjectEntity>>();

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> Users { get; set; } = new MList<Lite<UserEntity>>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PlanningGroupOperation
{
    public static readonly ExecuteSymbol<PlanningGroupEntity> Save;
    public static readonly DeleteSymbol<PlanningGroupEntity> Delete;
}
