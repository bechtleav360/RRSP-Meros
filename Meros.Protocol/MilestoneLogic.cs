using Meros.Project;
using Meros.Project.Portfolio;
using Signum.Authorization;

namespace Meros.Protocol;

public static class MilestoneLogic
{
    public static Action<MilestoneEntity> CreateRisk = null!;


    [AutoExpressionField]
    public static IQueryable<MilestoneEntity> Milestones(this UserEntity e) =>
            As.Expression(() => Database.Query<MilestoneEntity>().Where(a => a.Domain.Entity.Members().Any(m => m.User.Is(e))));

    [AutoExpressionField]
    public static IQueryable<MilestoneEntity> Milestones(this IDomainEntity e) =>
        As.Expression(() => Database.Query<MilestoneEntity>().Where(a => a.Domain.Is(e)));

    [AutoExpressionField]
    public static IQueryable<MilestoneEntity> AllMilestones(this IDomainEntity e) =>
        As.Expression(() => Database.Query<MilestoneEntity>().Where(a => a.Domain.Is(e) || a.Domain.Parent().Is(e) || a.Domain.Parent()!.Parent().Is(e)));

    [AutoExpressionField]
    public static string AccomplishedMilestones(this IDomainEntity domain) =>
        As.Expression(() => $"{domain.Milestones().Count(m => m.Progress >= 1)} / {domain.Milestones().Count()}");

    [AutoExpressionField]
    public static string AllAccomplishedMilestones(this IDomainEntity domain) =>
        As.Expression(() => $"{domain.AllMilestones().Count(m => m.Progress >= 1)} / {domain.AllMilestones().Count()}");

    [AutoExpressionField]
    public static decimal MilestonesProgress(this IDomainEntity domain) =>
        As.Expression(() => domain.Milestones().Any() ? domain.Milestones().Count(m => m.Progress >= 1) / (decimal)domain.Milestones().Count() : 0m);

    [AutoExpressionField]
    public static decimal AllMilestonesProgress(this IDomainEntity domain) =>
        As.Expression(() => domain.AllMilestones().Any() ? domain.AllMilestones().Count(m => m.Progress >= 1) / (decimal)domain.AllMilestones().Count() : 0m);

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<MilestoneEntity>()
            .WithExpressionFrom((IDomainEntity p) => p.Milestones())
            .WithExpressionFrom((UserEntity u) => u.Milestones())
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

        QueryLogic.Expressions.Register((IDomainEntity d) => d.AccomplishedMilestones(), MilestoneMessage.AccomplishedMilestones);
        QueryLogic.Expressions.Register((IDomainEntity d) => d.AllAccomplishedMilestones(), MilestoneMessage.AllAccomplishedMilestones);
        QueryLogic.Expressions.Register((IDomainEntity d) => d.MilestonesProgress(), MilestoneMessage.MilestonesProgress);
        QueryLogic.Expressions.Register((IDomainEntity d) => d.AllMilestonesProgress(), MilestoneMessage.AllMilestonesProgress).Do(ex => { ex.ForceFormat = "p"; });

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
