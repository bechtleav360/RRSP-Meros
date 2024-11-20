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
                .WithUniqueIndex(p => new {  p.User }, p => p.State == PlanningState.Active || p.State == PlanningState.Draft)
                .WithExpressionFrom((UserEntity u) => u.Plannings())
                .WithVirtualMList(e => e.Targets, t => t.Planning)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.AgreedOn,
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
                      e.Deadline,
                      e.Completed
                  });
        }
    }
}


public class PlanningGraph : Graph<PlanningEntity, PlanningState>
{
    public static void Register()
    {
        GetState = p => p.State;

        new ConstructFrom<UserEntity>(PlanningOperation.CreatePlanFromUser)
        {
            ToStates = { PlanningState.Draft },
            Construct = (u, _) =>
            {
                var last = u.Plannings().MaxBy(p => p.AgreedOn);
                if (last != null)
                    return last.ConstructFrom(PlanningOperation.CreateNext);

                return new PlanningEntity
                {
                    User = u.ToLite(),
                    AgreedOn = Clock.Today,
                    State = PlanningState.Draft,
                };
            },
        }.Register();

        new ConstructFrom<PlanningEntity>(PlanningOperation.CreateNext)
        {

            ToStates = { PlanningState.Draft },
            CanConstruct = e => e.Next() != null ? PlanningMessage.ThisPlanIsNotTheLastPlan.NiceToString() :
            e.State != PlanningState.Closed ? "This plann should be closed first": 
            null,
            Construct = (e, _) => new PlanningEntity
            {
                User = e.User,
                AgreedOn = Clock.Today,
                Previous = e.ToLite(),
                Targets = e.Targets.Where(t => !t.Completed).Select(t => t.Clone()).ToMList(),
                State = PlanningState.Draft,
            },
        }.Register();

        new Execute(PlanningOperation.Save)
        {
            FromStates = { PlanningState.Draft },
            ToStates = { PlanningState.Draft },
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => { },
        }.Register();

        new Execute(PlanningOperation.Activate)
        {
            FromStates = { PlanningState.Draft },
            ToStates = { PlanningState.Active },
            Execute = (e, _) =>
            {
                e.State = PlanningState.Active;
            },
        }.Register();

        new Execute(PlanningOperation.BackToDraft)
        {
            FromStates = { PlanningState.Active },
            ToStates = { PlanningState.Draft },
            Execute = (e, _) =>
            {
                e.State = PlanningState.Draft;
            },
        }.Register();


        new Execute(PlanningOperation.Close)
        {
            FromStates = { PlanningState.Active },
            ToStates = { PlanningState.Closed },
            Execute = (e, _) =>
            {
                e.State = PlanningState.Closed;
            },
        }.Register();

        new Execute(PlanningOperation.Reopen)
        {
            CanExecute = a => Database.Query<PlanningEntity>().Any(p => p.User.Is(p.User) && p.State != PlanningState.Closed) ? "There is already another non-closed planning" : null,
            FromStates = { PlanningState.Closed },
            ToStates = { PlanningState.Active },
            Execute = (e, _) =>
            {
                e.State = PlanningState.Active;
            },
        }.Register();


        new Delete(PlanningOperation.Delete)
        {
            FromStates = {  PlanningState.Draft, PlanningState.Closed },
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}
