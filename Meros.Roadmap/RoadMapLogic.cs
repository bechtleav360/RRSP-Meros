using Meros.Project;
using Meros.Protocol;

namespace Meros.Roadmap;

public static class RoadmapLogic
{
    [AutoExpressionField]
    public static IQueryable<RoadmapEntity> Roadmaps(this ProjectEntity e) =>
        As.Expression(() => Database.Query<RoadmapEntity>().Where(a => a.Project.Is(e)));

    [AutoExpressionField]
    public static IQueryable<RoadmapTopicEntity> RoadmapTopics(this ProjectEntity e) =>
        As.Expression(() => Database.Query<RoadmapTopicEntity>().Where(a => a.Roadmap.Entity.Project.Is(e)));

    [AutoExpressionField]
    public static IQueryable<RoadmapTopicEntity> Topics(this RoadmapEntity e) =>
        As.Expression(() => Database.Query<RoadmapTopicEntity>().Where(a => a.Roadmap.Is(e)));

    [AutoExpressionField]
    public static string RoadmapChart(this RoadmapEntity e) =>
        As.Expression(() => e.Id.ToString());

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(MilestoneEntity), typeof(MilestoneRoadmapMixin));


            sb.Include<RoadmapEntity>()
                .WithSave(RoadmapOperation.Save)
                .WithDelete(RoadmapOperation.Delete)
                .WithExpressionTo(e => e.Topics())
                .WithExpressionFrom((ProjectEntity p) => p.Roadmaps())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Project,
                    RoadmapChart = e.RoadmapChart()
                });

            QueryLogic.Expressions.Register((RoadmapEntity r) => r.RoadmapChart(), RoadmapMessage.RoadmapChart);

            sb.Include<RoadmapTopicEntity>()
                .WithVirtualMList(e => e.Milestones, m => m.Mixin<MilestoneRoadmapMixin>().RoadmapTopic,
                onSave: (m, t) => m.Execute(MilestoneOperation.Save),
                onRemove: (m, t) => m.Execute(RoadmapTopicOperation.ClearRoadmapTopic))
                .WithExpressionFrom((ProjectEntity p) => p.RoadmapTopics())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Roadmap
                });


            new Graph<MilestoneEntity>.Execute(RoadmapTopicOperation.ClearRoadmapTopic)
            {
                Execute = (e, _) =>
                {
                    e.Mixin<MilestoneRoadmapMixin>().RoadmapTopic = null;
                    e.Save();
                },
            }.Register();

            RoadmapTopicGraph.Register();
        }
    }

    public class RoadmapTopicGraph : Graph<RoadmapTopicEntity>
    {
        public static void Register()
        {

            new Execute(RoadmapTopicOperation.Save)
            {

                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => {
                    using(OperationLogic.AllowSave<MilestoneEntity>())
                        e.Save();
                },
            }.Register();

            new Delete(RoadmapTopicOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();

        }
    }
}
