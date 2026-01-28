using Meros.Project;

namespace Meros.Protocol;

public static class MilestoneLogic
{
    public static Action<MilestoneEntity> CreateRisk = null!;

    [AutoExpressionField]
    public static IQueryable<MilestoneEntity> Milestones(this IDomainEntity e) =>
        As.Expression(() => Database.Query<MilestoneEntity>().Where(a => a.Domain.Is(e)));

    [AutoExpressionField]
    public static string MilestonesCount(this IDomainEntity domain) =>
        As.Expression(() => $"{domain.Milestones().Count(m => m.TargetDate <= Clock.Today)} / {domain.Milestones().Count()}");

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<MilestoneEntity>()
            .WithExpressionFrom((IDomainEntity p) => p.Milestones())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.TargetDate,
                e.Progress,
                e.Domain
            });

        MilestoneGraph.Register();

        QueryLogic.Expressions.Register((IDomainEntity d) => d.MilestonesCount(), MilestoneMessage.MilestonesCount);

        DomainRoleLogic.RegisterDomain<MilestoneEntity>(mp => mp.Domain, compile: true);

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
