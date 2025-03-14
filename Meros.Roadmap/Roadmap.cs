

using Meros.Project;
using Meros.Protocol;

namespace Meros.Roadmap;
[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RoadmapEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<EventEntity> Events { get; set; } = new MList<EventEntity>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class RoadmapOperation
{
    public static readonly ExecuteSymbol<RoadmapEntity> Save;
    public static readonly DeleteSymbol<RoadmapEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RoadmapTopicEntity : Entity
{
    public Lite<RoadmapEntity> Roadmap { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 20)]
    [Format(FormatAttribute.Color)]
    public string Color { get; set; }

    [PreserveOrder, NoRepeatValidator, Ignore, QueryableProperty, BindParent]
    public MList<MilestoneEntity> Milestones { get; set; } = new MList<MilestoneEntity>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class RoadmapTopicOperation
{
    public static readonly ExecuteSymbol<RoadmapTopicEntity> Save;
    public static readonly DeleteSymbol<RoadmapTopicEntity> Delete;
    public static readonly ExecuteSymbol<MilestoneEntity> ClearRoadmapTopic;
}

public class RoadmapModel : ModelEntity
{
    public bool HideLines { get; set; }
}

public enum RoadmapMessage
{
    StartDate,
    EndDate,
    RoadmapChart,
    NewTopic,
    NewEvent,
    NewMilestone,
    SecondRenderMode
}


public class MilestoneRoadmapMixin : MixinEntity
{
    MilestoneRoadmapMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<RoadmapTopicEntity>? RoadmapTopic { get; set; }
}
