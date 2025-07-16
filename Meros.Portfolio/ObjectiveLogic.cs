using Meros.Project;
using Meros.ProjectStatusReport;
using static Meros.Portfolio.PortfolioLogic;

namespace Meros.Portfolio;

public static class ObjectiveLogic
{

    [AutoExpressionField]
    public static ObjectiveEntity? Objective(this PortfolioEntity e) =>
        As.Expression(() => Database.Query<ObjectiveEntity>().Where(a => a.Scope.Is(e)).FirstOrDefault());

    [AutoExpressionField]
    public static ObjectiveEntity? Objective(this ProjectInitiationRequestEntity e) =>
        As.Expression(() => Database.Query<ObjectiveEntity>().Where(a => a.Scope.Is(e)).FirstOrDefault());

    [AutoExpressionField]
    public static IQueryable<ObjectiveEntity> Objectives(this ProjectInitiationRequestEntity e) =>
    As.Expression(() => Database.Query<ObjectiveEntity>().Where(a => a.Scope.Is(e)));

    [AutoExpressionField]
    public static bool HasWarning(this ObjectiveEntity e) => As.Expression(() => e.KeyResults.Any(kr => kr.NewChildObjectiveAdded));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ObjectiveEntity>()
                .WithVirtualMList(o => o.KeyResults, k => k.Objective)
                .WithExpressionFrom((PortfolioEntity p) => p.Objective())
                .WithExpressionFrom((ProjectInitiationRequestEntity p) => p.Objective())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Title,
                    e.Progress,
                    e.Scope
                });
            ObjectiveGraph.Register();

            QueryLogic.Expressions.Register((ObjectiveEntity o) => o.HasWarning());

            sb.Schema.EntityEvents<ObjectiveEntity>()
                .RegisterBinding(o => o.ParentKeyResults, () => true, () => (obj, rowId) => ToMListWithIds(Database.Query<KeyResultEntity>().Where(kr => kr.ChildObjectives.Any(a => a.Objective.Is(obj))).Select(a => a.ToLite())));
            
            MixinDeclarations.AssertDeclared(typeof(ProjectStatusReportEntity), typeof(ProjectStatusKeyResultsMixin));

            OperationLogic.FindConstructFrom(ProjectStatusReportOperation.NewStatusReportFromProject)
                .OverrideConstruct(prev => (proj, args) =>
                {
                    var psr = prev(proj, args);
                    psr?.Mixin<ProjectStatusKeyResultsMixin>().KeyResults.AddRange(GetKeyResult(proj.ToLite()));
                    return psr;
                });

            OperationLogic.FindConstructFrom(ProjectStatusReportOperation.Clone)
                 .OverrideConstruct(prev => (original, args) =>
                 {
                     var psr = prev(original, args);
                     psr?.Mixin<ProjectStatusKeyResultsMixin>().KeyResults.AddRange(GetKeyResult(original.Project));
                     return psr;
                 });

            new Graph<ProjectStatusReportEntity>.Execute(ProcesStatusReportObjectivesOperation.PublishToObjectives)
            {
                CanExecute = psr => psr.Project.InDB(p => p.LastProjectStatusReport()!.ToLite()).Is(psr) ? null : "Not last",
                Execute = (psr, args) =>
                {
                    using(new EntityCache())
                    {
                        var keyResults = psr.Mixin<ProjectStatusKeyResultsMixin>().KeyResults;
                        EntityCache.Add(keyResults.Select(a => a.KeyResult));

                        foreach (var gr in keyResults.GroupBy(a => a.KeyResult.Objective))
                        {
                            var obj = gr.Key.Retrieve();
                            foreach (var item in gr)
                            {
                                var objKr = obj.KeyResults.SingleEx(a => a.Is(item.KeyResult));
                                objKr.CurrentValue = item.CurrentValue;
                                objKr.Progress = item.Progress;
                                item.KeyResult = objKr;
                            }

                            obj.Execute(ObjectiveOperation.Save);
                        }
                    }
                }
            }.Register();
        }
    }

    static IQueryable<KeyResultUpdateEmbedded> GetKeyResult(Lite<ProjectEntity> proj)
    {
        return from o in Database.Query<ObjectiveEntity>()
               where ((ProjectInitiationRequestEntity)o.Scope!.Entity).Project.Is(proj)
               from kr in o.KeyResults
               select new KeyResultUpdateEmbedded
               {
                   KeyResult = kr,
                   CurrentValue = kr.CurrentValue,
                   Progress = kr.Progress,
               };
    }

    public static MList<Lite<T>> ToMListWithIds<T>(IEnumerable<Lite<T>> elements)
    where T : Entity
    {
        return new MList<Lite<T>>(elements.Select(line => new MList<Lite<T>>.RowIdElement(line, line.Id, null)));
    }

    public class ObjectiveGraph : Graph<ObjectiveEntity>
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

                    Database.Query<KeyResultEntity>()
                    .Where(kr => e.ParentKeyResults.Contains(kr.ToLite()) && !kr.ChildObjectives.Any(co => co.Objective.Is(e)))
                    .UnsafeInsertMList((KeyResultEntity kr) => kr.ChildObjectives, kr => new MListElement<KeyResultEntity, ChildObjectiveEmbedded>
                    {
                        Parent = kr,
                        Element = new ChildObjectiveEmbedded
                        {
                            Objective = e.ToLite(),
                            
                        },
                        RowOrder = kr.ChildObjectives.Count
                    });


                    Database.MListQuery((KeyResultEntity kr) => kr.ChildObjectives)
                    .Where(mle => mle.Element.Objective.Is(e.ToLite()) && !e.ParentKeyResults.Contains(mle.Parent.ToLite()))
                    .UnsafeDeleteMList();

                    UpdateWarnings();
                    UpdateProgress();                    
                },
            }.Register();

            new Delete(ObjectiveOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.Delete();
                    UpdateWarnings();
                    UpdateProgress();
                },
            }.Register();
        }

        public static void UpdateWarnings()
        {
            for (int i = 0; i < 10; i++)
            {
                var rows = (from kr in Database.Query<KeyResultEntity>()
                            let shouldWarning = kr.ChildObjectives.Any(co => co.Weight == null || co.Objective.Entity.KeyResults.Any(kr2 => kr2.NewChildObjectiveAdded))
                            where shouldWarning != kr.NewChildObjectiveAdded
                            select new { kr, shouldWarning })
                   .UnsafeUpdatePart(p => p.kr)
                   .Set(kr => kr.NewChildObjectiveAdded, p => p.shouldWarning)
                   .Execute();

                if (rows == 0)
                    break;

                if (i == 9)
                    throw new InvalidOperationException("Infinite loop?");
            }

        }

        public static void UpdateProgress()
        {
            for (int i = 0; i < 10; i++)
            {
                var updatedObj = (from obj in Database.Query<ObjectiveEntity>()
                                  let totalWeight = obj.KeyResults.Sum(kr => kr.Weight)
                                  let weightedSum = obj.KeyResults.Sum(kr => kr.Weight * (kr.Progress ?? 0))
                                  let shouldProgress = totalWeight == 0 ? 0 : Math.Round(weightedSum / totalWeight, 2)
                                  where !obj.Progress.HasValue || shouldProgress != obj.Progress
                                  select new { obj, shouldProgress })
                   .UnsafeUpdatePart(p => p.obj)
                   .Set(obj => obj.Progress, p => p.shouldProgress)
                   .Execute();

                var updateKrs = (from kr in Database.Query<KeyResultEntity>()
                                 where kr.Objective.Entity.Scope is Lite<PortfolioEntity> ||
                                    kr.Objective.Entity.Scope is Lite<ProjectInitiationRequestEntity> && 
                                    ((Lite<ProjectInitiationRequestEntity>)kr.Objective.Entity.Scope).Entity.Type == ProjectType.Program                                    
                                 let totalWeight = kr.ChildObjectives.Where(co => co.Weight != null).Sum(co => co.Weight!.Value)
                                 let weightedSum = kr.ChildObjectives.Where(co => co.Weight != null).Sum(co => co.Weight!.Value * (co.Objective.Entity.Progress ?? 0))
                                 let shouldProgress = kr.ChildObjectives.All(co => co.Weight == null) || totalWeight == 0 ? 0 : Math.Round(weightedSum / totalWeight, 2)                                        
                                 where !kr.Progress.HasValue || shouldProgress != kr.Progress
                                 select new { kr, shouldProgress })
                   .UnsafeUpdatePart(p => p.kr)
                   .Set(kr => kr.Progress, p => p.shouldProgress)
                   .Execute();

                if (updateKrs == 0 && updatedObj == 0)
                    break;

                if (i == 9)
                    throw new InvalidOperationException("Infinite loop?");
            }

        }
    }
}
