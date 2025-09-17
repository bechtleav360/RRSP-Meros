using Meros.Project;
using Meros.StatusReport;

namespace Meros.Portfolio;

public static class GoalLogic
{
    [AutoExpressionField]
    public static IQueryable<GoalEntity> Goals(this IDomainEntity e) =>
    As.Expression(() => Database.Query<GoalEntity>().Where(a => a.Domain.Is(e)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<GoalEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Title,
                    e.Progress,
                    e.Domain
                });
            ObjectiveGraph.Register();


            sb.Schema.EntityEvents<GoalEntity>()
                .RegisterBinding(o => o.ParentGoals, () => true, () => (obj, rowId) => ToMListWithIds(Database.Query<GoalEntity>().Where(kr => kr.ChildGoals.Any(a => a.Goal.Is(obj))).Select(a => a.ToLite())));
            
            MixinDeclarations.AssertDeclared(typeof(StatusReportEntity), typeof(ProjectStatusKeyResultsMixin));

            OperationLogic.FindConstructFrom(StatusReportOperation.NewStatusReport)
                .OverrideConstruct(prev => (proj, args) =>
                {
                    var psr = prev(proj, args);
                    psr?.Mixin<ProjectStatusKeyResultsMixin>().Goals.AddRange(GetKeyResult(proj.ToLite()));
                    return psr;
                });

            OperationLogic.FindConstructFrom(StatusReportOperation.Clone)
                 .OverrideConstruct(prev => (original, args) =>
                 {
                     var psr = prev(original, args);
                     psr?.Mixin<ProjectStatusKeyResultsMixin>().Goals.AddRange(GetKeyResult(original.Domain));
                     return psr;
                 });

            new Graph<StatusReportEntity>.Execute(ProcesStatusReportObjectivesOperation.PublishToGoals)
            {
                CanExecute = psr => psr.Domain.InDB(p => p.LastStatusReport()!.ToLite()).Is(psr) ? null : "Not last",
                Execute = (psr, args) =>
                {
                    using(new EntityCache())
                    {
                        foreach (var item in psr.Mixin<ProjectStatusKeyResultsMixin>().Goals)
                        {
                            var goal = item.Goal.Retrieve();
                            goal.Progress = item.Progress;
                            goal.Execute(ObjectiveOperation.Save);
                        }
                    }
                }
            }.Register();
        }
    }

    static IQueryable<GoalUpdateEmbedded> GetKeyResult(Lite<IDomainEntity> domain)
    {
        return from g in Database.Query<GoalEntity>()
               where g.Domain.Is(domain)
               select new GoalUpdateEmbedded
               {
                   Goal = g.ToLite(),
                   Progress = g.Progress,
               };
    }

    public static MList<Lite<T>> ToMListWithIds<T>(IEnumerable<Lite<T>> elements)
    where T : Entity
    {
        return new MList<Lite<T>>(elements.Select(line => new MList<Lite<T>>.RowIdElement(line, line.Id, null)));
    }

    public class ObjectiveGraph : Graph<GoalEntity>
    {
        public static void Register()
        {
            new Execute(ObjectiveOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.Save();

                    Database.Query<GoalEntity>()
                    .Where(g => e.ParentGoals.Contains(g.ToLite()) && !g.ChildGoals.Any(co => co.Goal.Is(e)))
                    .UnsafeInsertMList((GoalEntity g) => g.ChildGoals, kr => new MListElement<GoalEntity, ChildGoalEmbedded>
                    {
                        Parent = kr,
                        Element = new ChildGoalEmbedded
                        {
                            Goal = e.ToLite(),
                        },
                        RowOrder = kr.ChildGoals.Count
                    });


                    Database.MListQuery((GoalEntity g) => g.ChildGoals)
                    .Where(mle => mle.Element.Goal.Is(e.ToLite()) && !e.ParentGoals.Contains(mle.Parent.ToLite()))
                    .UnsafeDeleteMList();

                    UpdateProgress();                    
                },
            }.Register();

            new Delete(ObjectiveOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.Delete();
                    UpdateProgress();
                },
            }.Register();
        }

      
        public static void UpdateProgress()
        {
            for (int i = 0; i < 10; i++)
            {
                var updatedObj = (from obj in Database.Query<GoalEntity>()
                                  let totalWeight = obj.ChildGoals.Sum(cg => cg.Weight ?? 1)
                                  let weightedSum = obj.ChildGoals.Sum(cg => (cg.Weight ?? 1) * (cg.Goal.Entity.Progress ?? 0))
                                  let shouldProgress = totalWeight == 0 ? 0 : Math.Round(weightedSum / totalWeight, 2)
                                  where !obj.Progress.HasValue || shouldProgress != obj.Progress
                                  select new { obj, shouldProgress })
                                   .UnsafeUpdatePart(p => p.obj)
                                   .Set(obj => obj.Progress, p => p.shouldProgress)
                                   .Execute();

                if (updatedObj == 0)
                    break;

                if (i == 9)
                    throw new InvalidOperationException("Infinite loop?");
            }

        }
    }
}
