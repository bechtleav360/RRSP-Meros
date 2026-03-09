using Meros.Project;
using Microsoft.Graph.Models;
using Signum.Authorization;
using Signum.Files;

namespace Meros.PlanningProject.PSC;

public static class GoalLogic
{
    [AutoExpressionField]
    public static IQueryable<GoalEntity> Goals(this IDomainEntity e) =>
        As.Expression(() => Database.Query<GoalEntity>().Where(a => a.Domain.Is(e)));

    [AutoExpressionField]
    public static decimal GoalsProgress(this IDomainEntity e) =>
        As.Expression(() => Database.Query<GoalEntity>().Where(g => g.Domain.Is(e) && g.Parent == null).Average(g =>  (decimal?)g.Progress) ?? 0);

    [AutoExpressionField]
    public static bool IsLeaf(this GoalEntity e) =>
        As.Expression(() => Database.Query<GoalEntity>().None(a => a.Parent.Is(e)));

    [AutoExpressionField]
    public static CompletedGoals CompletedGoals(this IDomainEntity p) => As.Expression(() => new CompletedGoals
    {
        Completed = p.Goals().Count(a => a.Progress >= 1),
        Total = p.Goals().Count()
    });

    [AutoExpressionField]
    public static string CompletedGoalsCount(this IDomainEntity d) => 
        As.Expression(() => $"{d.Goals().Count(a => a.Progress >= 1)} / {d.Goals().Count()}");

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        sb.Include<GoalEntity>()
            .WithExpressionFrom((IDomainEntity domain) => domain.Goals())
           
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.UniqID,
                e.RouteId,
                e.Title,
                e.Domain,
            });
        GoalGraph.Register();
        QueryLogic.Expressions.Register((IDomainEntity g) => g.CompletedGoals(), GoalMessage.CompletedGoals);
        QueryLogic.Expressions.Register((IDomainEntity g) => g.CompletedGoalsCount(), GoalMessage.CompletedGoalsCount);
        QueryLogic.Expressions.Register((IDomainEntity g) => g.GoalsProgress(), GoalMessage.Progress);
        QueryLogic.Expressions.Register((GoalEntity g) => g.IsLeaf());

        QueryUtils.RegisterOrderAdapter((CompletedGoals cg) => cg.Total == 0 ? -1 : (decimal)cg.Completed / cg.Total + cg.Total * 0.0001m);

        DomainRoleLogic.RegisterDomain<GoalEntity>(pg => pg.Domain);
        DomainRoleLogic.RegisterDomainByAutoParents<GoalEntity>(sr => sr.Domain, compile: true);
        DomainRoleLogic.RegisterDomainByChildren<GoalEntity>(sr => sr.Domain, compile: true);
    }

    public class GoalGraph : Graph<GoalEntity>
    {
        public static void Register()
        {
            new Execute(GoalOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    var oldData = e.IsNew ? null : e.InDB(g => new { g.Parent, g.Progress, g.AppliesTo });
                    var isNew = e.IsNew;
                    e.HandleSave();
                    e.Save();

                    List<GoalParentInfo> parents = [];
                    if(isNew || 
                    oldData != null && (e.Progress != oldData.Progress || !oldData.Parent.Is(e.Parent) || !oldData.AppliesTo.Is(e.AppliesTo)))
                    {
                        if(e.Parent != null)
                            parents.Add(new GoalParentInfo { parent = e.Parent, isParentDomainGoal = false });
                        if (oldData != null && !oldData.Parent.Is(e.Parent) && oldData.Parent != null)
                            parents.Add(new GoalParentInfo { parent = oldData.Parent, isParentDomainGoal = false });
                        if(e.AppliesTo != null)
                            parents.Add(new GoalParentInfo { parent = e.AppliesTo, isParentDomainGoal = true});
                        if (oldData != null && !oldData.AppliesTo.Is(e.AppliesTo) && oldData.AppliesTo != null)
                            parents.Add(new GoalParentInfo { parent = oldData.AppliesTo, isParentDomainGoal = true });

                        if (parents.Count > 0)
                        {
                            using (var ec = new EntityCache())
                            {
                                EntityCache.Add(e);
                                UpdateParentsData(parents);
                            }
                        }
                    }
                },
            }.Register();

            new Execute(GoalOperation.CreateSibling)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<GoalEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                    List<GoalParentInfo> parents = [];
                    if (e.Parent != null)
                        parents.Add(new GoalParentInfo { parent = e.Parent, isParentDomainGoal = false });
                    if (e.AppliesTo != null)
                        parents.Add(new GoalParentInfo { parent = e.AppliesTo, isParentDomainGoal = true });
                    if (parents.Count > 0)
                        UpdateParentsData(parents);
                },
            }.Register();

            new Execute(GoalOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    List<GoalParentInfo> parents = [];
                    if (e.Parent != null) // old parent
                        parents.Add(new GoalParentInfo { parent = e.Parent, isParentDomainGoal = false });

                    e.HandleMove(model);

                    if (e.Parent != null) // new parent
                        parents.Add(new GoalParentInfo { parent = e.Parent, isParentDomainGoal = false });

                    if (parents.Count > 0)
                        UpdateParentsData(parents);
                },
            }.Register();

            new Delete(GoalOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    List<GoalParentInfo> parents = [];
                    if (e.Parent != null)
                        parents.Add(new GoalParentInfo { parent = e.Parent, isParentDomainGoal = false });
                    if (e.AppliesTo != null)
                        parents.Add(new GoalParentInfo { parent = e.AppliesTo, isParentDomainGoal = true });

                    e.HandleDelete();

                    if (parents.Count > 0)
                        UpdateParentsData(parents);
                },
            }.Register();
        }

        class GoalParentInfo
        {
            public Lite<GoalEntity> parent;
            public bool isParentDomainGoal;
        }

        private static void UpdateParentsData(List<GoalParentInfo> parentInfos)
        {
            using (AuthLogic.Disable())
            {
                var parents = parentInfos.Select(i => i.parent).ToList();
                var goals = Database.Query<GoalEntity>().Where(g =>
                    parents.Contains(g.ToLite()) ||
                    g.Parent != null && parents.Contains(g.Parent) ||
                    g.AppliesTo != null && parents.Contains(g.AppliesTo)).ToList();
                var dic = goals.ToDictionary(g => g.ToLite());

                List<GoalParentInfo> list = [];
                foreach (var info in parentInfos.OrderBy(i => i.isParentDomainGoal))
                {
                    var children = goals.Where(g => g.Parent.Is(info.parent) || g.AppliesTo.Is(info.parent));
                    var goal = dic.GetOrThrow(info.parent);
                    var progress = children.Any() ? children.Average(g => g.Progress) : 0;
                    if (progress != goal.Progress)
                    {
                        goal.Progress = progress.RoundTo(4);
                        goal.Save();

                        if (goal.Parent != null)
                            list.Add(new GoalParentInfo { parent = goal.Parent, isParentDomainGoal = false });
                        if (goal.AppliesTo != null)
                            list.Add(new GoalParentInfo { parent = goal.AppliesTo, isParentDomainGoal = true });
                    }
                }
                if (list.Count > 0)
                    UpdateParentsData(list);
            }
        }
    }
}

public class CompletedGoals
{
    public int Completed;
    public int Total;
}
