using Meros.Project;
using Meros.WorkLogs;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Engine.Sync;


namespace Meros.Planning;

public static class AbsenceTimeLogic
{

    [AutoExpressionField]
    public static AbsenceTimeEntity? AbsenceTime(this ProjectMemberEntity e) =>
        As.Expression(() => Database.Query<AbsenceTimeEntity>().Where(a => a.User.Is(e.User) && a.State == AbsenceTimeState.Saved &&
            a.StartDate <= Clock.Now.ToDateOnly() && a.EndDate >= Clock.Now.ToDateOnly()).FirstOrDefault());

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<AbsenceTimeEntity>()
                .WithExpressionFrom((ProjectMemberEntity m) => m.AbsenceTime())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.StartDate,
                    e.EndDate,
                    e.State
                });

            AbsenceTimeGraph.Register();

            AlertLogic.RegisterAlertType(AbsenceTimeAlert.AbsenceTimeCreated, AbsenceTimeAlertMessage.UnplannedAbsenceTimeCreated);

            AlertLogic.RegisterAlertType(AbsenceTimeAlert.AbsenceTimeDeleted, AbsenceTimeAlertMessage.UnplannedAbsenceTimeDeleted);
        }
    }

    public class AbsenceTimeGraph : Graph<AbsenceTimeEntity, AbsenceTimeState>
    {
        public static void Register()
        {
            GetState = f => f.State;

            new Construct(AbsenceTimeOperation.Create)
            {
                ToStates = { AbsenceTimeState.New },

                Construct = (_) => new AbsenceTimeEntity
                {
                    User = UserEntity.Current,
                    StartDate = Clock.Now.ToDateOnly(),
                    EndDate = Clock.Now.ToDateOnly(),
                }
            }.Register();

            new Execute(AbsenceTimeOperation.Save)
            {
                FromStates = { AbsenceTimeState.New },
                ToStates = { AbsenceTimeState.Saved },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {                    
                    if(Database.Query<AbsenceTimeEntity>().Any(a => a.User.Is(e.User) && a.State == AbsenceTimeState.Saved && a.StartDate <= e.EndDate && a.EndDate >= e.StartDate))
                        throw new InvalidOperationException(AbsenceTimeMessage.IsOverlappingWithOtherAbsenceTime.NiceToString());

                    e.State = AbsenceTimeState.Saved;
                    e.Save();
                    SyncPlans(e);

                    e.User.Retrieve().Projects().ToList().ForEach(project => e.CreateAlert(AbsenceTimeAlert.AbsenceTimeCreated,
                        recipient: project.ProjectManager, groupTarget: project.ToLite()));
                },
            }.Register();

            new Execute(AbsenceTimeOperation.Delete)
            {
                FromStates = { AbsenceTimeState.Saved},
                ToStates = { AbsenceTimeState.Deleted},
                Execute = (e, _) =>
                {
                    e.State = AbsenceTimeState.Deleted;
                    e.Save();

                    Database.Query<DayPlanEntity>()
                    .Where(dp => dp.User.Is(e.User) && dp.Date >= e.StartDate && dp.Date <= e.EndDate)
                    .ToList()
                    .ForEach(dp => 
                    {
                        dp.OtherAbsenceTime = 0;
                        dp.Execute(DayPlanOperation.Save);
                    });

                    e.User.Retrieve().Projects().ToList().ForEach(project => e.CreateAlert(AbsenceTimeAlert.AbsenceTimeDeleted,
                        recipient: project.ProjectManager, groupTarget: project.ToLite()));
                },
            }.Register();
        }
    }

    public static void SyncPlans(AbsenceTimeEntity e)
    {
        var current = Database.Query<DayPlanEntity>().Where(dp => dp.User.Is(e.User) && dp.Date >= e.StartDate && dp.Date <= e.EndDate).ToList();

        var availableTime = e.User.InDB(u => u.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay);
        
        var should = e.StartDate.To(e.EndDate.AddDays(1)).Select(d => new DayPlanEntity
            {
                User = e.User,
                Date = d,
                IsHolidayFromCalendar = false,
                OtherAbsenceTime = availableTime,
                AvailableTime = availableTime,
            }).ToList();

        using (Transaction tr = new Transaction())
        {
            Synchronizer.Synchronize(
                newDictionary: should.ToDictionary(n => n.Date),
                oldDictionary: current.ToDictionary(o => o.Date),

                createNew: (k, n) =>
                {
                    n.Execute(DayPlanOperation.Save);
                },

                removeOld: (k, o) =>
                {
                    o.OtherAbsenceTime = 0;
                    o.Execute(DayPlanOperation.Save);
                },

                merge: (k, n, o) =>
                {
                    o.OtherAbsenceTime = o.AvailableTime;
                    o.ProjectPlans.Clear();
                    o.Execute(DayPlanOperation.Save);
                });

            tr.Commit();
        }
    }
}
