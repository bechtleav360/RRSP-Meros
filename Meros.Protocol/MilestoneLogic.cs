using Meros.Project;

namespace Meros.Protocol;

public static class MilestoneLogic
{
    public static Action<MilestoneEntity> CreateRisk = null!;


    [AutoExpressionField]
    public static IQueryable<MilestoneEntity> Milestones(this ProjectEntity e) =>
        As.Expression(() => Database.Query<MilestoneEntity>().Where(a => a.Project.Is(e)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<MilestoneEntity>()
                .WithExpressionFrom((ProjectEntity p) => p.Milestones())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.TargetDate,
                    e.Responsible,
                    e.Project
                });

            MilestoneGraph.Register();
        }
    }

    public class MilestoneGraph : Graph<MilestoneEntity>
    {
        public static void Register()
        {
            new Execute(MilestoneOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    CreateRisk?.Invoke(e);
                },
            }.Register();


            new Delete(MilestoneOperation.Delete)
            {
                Delete = (e, _) => 
                { 
                    e.Delete(); 
                },
            }.Register();
        }
    }
}
