using Microsoft.Graph.Education.Classes.Item.Assignments.Item.Submissions.Item.Return;
using Signum.Authorization;

namespace Meros.Career.Planning;

public static class PlanningLogic
{

    [AutoExpressionField]
    public static PlanningEntity? Next(this PlanningEntity e) => As.Expression(() => Database.Query<PlanningEntity>().Where(p => p.Previous.Is(e)).SingleOrDefault());


    [AutoExpressionField]
    public static IQueryable<PlanningEntity> Plannings(this UserEntity e) =>
        As.Expression(() => Database.Query<PlanningEntity>().Where(a => a.User.Is(e)));


    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<PlanningEntity>()
                .WithExpressionFrom((UserEntity u) => u.Plannings())
                .WithVirtualMList(e => e.Targets, t => t.Planning, 
                    onSave: (s, t) => s.Execute(PlanningTargetOperation.Save),
                    onRemove: (s, t) => s.Delete(PlanningTargetOperation.Delete))
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.Date,
                    e.State
                });

            QueryLogic.Expressions.Register((PlanningEntity p) => p.Next(), PlanningMessage.Next);

            PlanningGraph.Register();

            sb.Include<PlanningTargetEntity>()
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Type,
                      e.Money,
                      e.EndDate,
                      e.Completed
                  });

            PlanningTargetGraph.Register();
        }
    }
}


public class PlanningGraph : Graph<PlanningEntity>
{
    public static void Register()
    {
        new ConstructFrom<UserEntity>(PlanningOperation.CreatePlanFromUser)
        {
            Construct = (u, _) =>
            {
                var last = u.Plannings().MaxBy(p => p.Date);
                if (last != null)
                    return last.ConstructFrom(PlanningOperation.CreateNext);

                return new PlanningEntity
                {
                    User = u.ToLite(),
                    Date = Clock.Today,
                };
            },
        }.Register();

        new ConstructFrom<PlanningEntity>(PlanningOperation.CreateNext)
        {
            CanConstruct = e => e.Next() != null ? PlanningMessage.ThisPlanIsNotTheLastPlan.NiceToString() : null,
            Construct = (e, _) => new PlanningEntity
            {
                User = e.User,
                Date = Clock.Today,
                Previous = e.ToLite(),
                Targets = e.Targets.Where(t => !t.Completed).Select(t => t.ConstructFrom(PlanningTargetOperation.Clone)).ToMList(),
            },
        }.Register();

        new Execute(PlanningOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => { },
        }.Register();

        new Delete(PlanningOperation.Delete)
        {
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}


public class PlanningTargetGraph : Graph<PlanningTargetEntity>
{
    public static void Register()
    {
        new ConstructFrom<PlanningTargetEntity>(PlanningTargetOperation.Clone)
        {
            Construct = (pt, _) => new PlanningTargetEntity
            {
                Completed = false,
                Type = pt.Type,
                Money = pt.Money,
                EndDate = pt.EndDate,
                SkillLevels = pt.SkillLevels.Select(s => new SkillLevelEmbedded { Skill = s.Skill, Level = s.Level }).ToMList(),
            },

        }.Register();
        new Execute(PlanningTargetOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => { },
        }.Register();

        new Delete(PlanningTargetOperation.Delete)
        {
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}
