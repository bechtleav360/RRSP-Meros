using Signum.Authorization;

namespace Meros.Project;
[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlanningGroupEntity : Entity
{
    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<IDomainEntity>> Domains { get; set; } = new MList<Lite<IDomainEntity>>();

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
