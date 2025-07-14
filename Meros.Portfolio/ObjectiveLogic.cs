using Meros.Project;
using static Meros.Portfolio.PortfolioLogic;

namespace Meros.Portfolio;

public static class ObjectiveLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ObjectiveEntity>()
                .WithVirtualMList(o => o.KeyResults, k => k.Objective)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Title,
                    e.Scope
                });
            ObjectiveGraph.Register();

            sb.Schema.EntityEvents<ObjectiveEntity>()
                .RegisterBinding(o => o.ParentKeyResults, () => true, () => (obj, rowId) => ToMListWithIds(Database.Query<KeyResultEntity>().Where(kr => kr.ChildObjectives.Any(a => a.Objective.Is(obj))).Select(a => a.ToLite())));
        }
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

        private static void UpdateWarnings()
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

        private static void UpdateProgress()
        {
            for (int i = 0; i < 10; i++)
            {

                var updatedObj = (from obj in Database.Query<ObjectiveEntity>()
                                  let shouldProgress = obj.KeyResults.Sum(kr => kr.Weight * kr.Progress) /
                                          obj.KeyResults.Sum(kr => kr.Weight)
                                  where shouldProgress != obj.Progress
                                  select new { obj, shouldProgress })
                   .UnsafeUpdatePart(p => p.obj)
                   .Set(obj => obj.Progress, p => p.shouldProgress)
                   .Execute();

                var updateKrs = (from kr in Database.Query<KeyResultEntity>()
                                 where kr.Objective.Entity.Scope is Lite<ProjectInitiationRequestEntity> && ((Lite<ProjectInitiationRequestEntity>)kr.Objective.Entity.Scope).Entity.Type != ProjectType.Program 
                                 let shouldProgress = kr.ChildObjectives.All(co => co.Weight == null) ? 0 :
                                     kr.ChildObjectives.Where(co => co.Weight != null).Sum(co => co.Weight!.Value * co.Objective.Entity.Progress) /
                                         kr.ChildObjectives.Where(co => co.Weight != null).Sum(co => co.Weight)
                                 where shouldProgress != kr.Progress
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
