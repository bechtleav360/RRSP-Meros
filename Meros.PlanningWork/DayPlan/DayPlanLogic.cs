using DocumentFormat.OpenXml;
using Meros.PlanningProject.Base;
using Meros.PlanningProject.PSC;
using Meros.PlanningWork.Sprint;
using Meros.Project;
using Meros.Tasks;
using Meros.WorkLogs;
using Signum.Authorization;
using Signum.Authorization.AzureAD;
using Signum.Engine.Sync;
using Signum.Scheduler;
using Signum.Word;
using System.Globalization;

namespace Meros.PlanningWork.DayPlan;

public static class DayPlanLogic
{
    [AutoExpressionField]
    public static bool IsAbsence(this DayPlanEntity e) => As.Expression(() => e.IsHolidayFromCalendar || e.OutlookAbsenceTime > 0 || e.OtherAbsenceTime > 0);

    [AutoExpressionField]
    public static decimal PlannedPercentage(this DayPlanEntity e) => As.Expression(() => 1 - e.RemainingTime / e.AvailableTime);

    [AutoExpressionField]
    public static bool HasArchivedProject(this DayPlanEntity e) => As.Expression(() => 
        e.DomainPlans.Any(pp => ((ProjectEntity)pp.Domain.Entity).State == DomainState.Archived && ((ProjectEntity)pp.Domain.Entity).LastOperationLog()!.Start.ToDateOnly() < e.Date));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(DomainRoleEntity), typeof(DomainRolePlanningMixin));

   

        sb.Include<DayPlanEntity>()
            .WithUniqueIndex(dp => new { dp.User, dp.Date })
            .WithUniqueIndexMList(dp => dp.DomainPlans, mle => new { mle.Parent, mle.Element.Domain, mle.Element.Label })
            .WithSave(DayPlanOperation.Save)
            .WithDelete(DayPlanOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.User,
                e.Date,
                e.AvailableTime,
                e.RemainingTime,
            });

        QueryLogic.Expressions.Register((DayPlanEntity dp) => dp.IsAbsence());
        QueryLogic.Expressions.Register((DayPlanEntity dp) => dp.HasArchivedProject());
        QueryLogic.Expressions.Register((DayPlanEntity dp) => dp.PlannedPercentage()).Do(dp => dp.ForceUnit = "p");

        OperationLogic.FindExecute(ProjectOperation.Archive).OverrideExecute(baseCall => (e, args) =>
        {
            baseCall(e, args);

            Database.MListQuery((DayPlanEntity dp) => dp.DomainPlans).Where(mle => mle.Element.Domain.Is(e) && mle.Parent.Date > Clock.Today)
                .UnsafeUpdateMList(mle => mle.Element.Time, mle => 0);

            Database.Query<DayPlanEntity>().Where(dp => dp.Date > Clock.Today && dp.DomainPlans.Any(p => p.Domain.Is(e)))
                .UnsafeUpdate(dp => dp.RemainingTime, dp => dp.CalculateReminingTime);

            Database.MListQuery((DayPlanEntity dp) => dp.DomainPlans).Where(mle => mle.Element.Domain.Is(e) && mle.Parent.Date > Clock.Today)
                .UnsafeDeleteMList();

            Database.Query<DefaultWeeklyProjectPlanEntity>().Where(wp => wp.Project.Is(e)).UnsafeDelete();
            
        });

        new Graph<HolidayCalendarEntity>.Execute(DayPlanOperation.SyncPlans)
        {
            Execute = (e, _) =>
            {
                SyncPlans(e);
            },
        }.Register();

        new Graph<HolidayCalendarEntity>.Execute(DayPlanOperation.AddPublicHolidays)
        {
            Execute = (e, _) =>
            {
                AddYearPublicHolidays(e, Clock.Now.AddMonths(6).Year);
            },
        }.Register();

        SimpleTaskLogic.Register(PublicHolidayTask.SyncWorkLogs, stc =>
        {
            var year = Clock.Now.Year;
            var yearCalendar = Database.Query<HolidayCalendarEntity>().SingleOrDefault(c => c.Holidays.First().Date.Year == year);

            using (CultureInfoUtils.ChangeBothCultures(CultureInfo.GetCultureInfo("de-DE")))
            {
                if (yearCalendar == null)
                {
                    yearCalendar = new HolidayCalendarEntity
                    {
                        Name = ResourcePlanMessage.PublicHolidays0.NiceToString(year)
                    };

                    yearCalendar.Execute(HolidayCalendarOperation.Save);

                    AddYearPublicHolidays(yearCalendar, year);
                }

                SyncPlans(yearCalendar);

                if (WorkLogLogic.HolidayTask != null)
                    WorkLogLogic.SyncWorkLog(yearCalendar, WorkLogLogic.HolidayTask, Clock.Now.YearStart().ToDateOnly());
            }
            return null;
        });

        DomainRoleLogic.RegisterDomains<DayPlanEntity>(a => a.User.Members().Select(a => a.Domain), dr => dr.Mixin<DomainRolePlanningMixin>().Planning, overridePr: PropertyRoute.Construct((DayPlanEntity p) => p.DomainPlans[0].Domain));
        DomainRoleLogic.RegisterDomain<SprintEntity>(s => s.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
    }


    public static void AddYearPublicHolidays(HolidayCalendarEntity entity, int year)
    {
        var holidays = new List<HolidayEmbedded>();

        holidays.Add(new HolidayEmbedded { Date = new DateOnly(year, 1, 1), Name = PublicHolidays.NewYearsDay.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = EasterSunday(year).AddDays(-2), Name = PublicHolidays.GoodFriday.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = EasterSunday(year).AddDays(1), Name = PublicHolidays.EasterMonday.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = new DateOnly(year, 5, 1), Name = PublicHolidays.LabourDay.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = EasterSunday(year).AddDays(39), Name = PublicHolidays.AscensionDay.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = EasterSunday(year).AddDays(50), Name = PublicHolidays.WhitMonday.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = EasterSunday(year).AddDays(60), Name = PublicHolidays.CorpusChristi.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = new DateOnly(year, 10, 3), Name = PublicHolidays.DayOfGermanUnity.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = new DateOnly(year, 11, 1), Name = PublicHolidays.AllSaintsDay.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = new DateOnly(year, 12, 25), Name = PublicHolidays.ChristmasDay.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = new DateOnly(year, 12, 26), Name = PublicHolidays._2ndDayOfChristmas.NiceToString() });

        var modified = false;

        holidays.ForEach(holiday =>
        {
            if (!entity.Holidays.Any(h => h.Date == holiday.Date))
            {
                entity.Holidays.Add(holiday);
                modified = true;
            }
        });

        if (modified)
            entity.Execute(HolidayCalendarOperation.Save);
    }

    private static DateOnly EasterSunday(int year)
    {
        int g = year % 19;
        int c = year / 100;
        int h = (c - c / 4 - (8 * c + 13) / 25
                                            + 19 * g + 15) % 30;
        int i = h - h / 28 * (1 - h / 28 *
                    (29 / (h + 1)) * ((21 - g) / 11));

        var day = i - (year + year / 4 +
                      i + 2 - c + c / 4) % 7 + 28;
        var month = 3;

        if (day > 31)
        {
            month++;
            day -= 31;
        }
        return new DateOnly(year, month, day);
    }

    public static void SyncPlans(HolidayCalendarEntity e, Lite<UserEntity>? user = null)
    {
        var holidays = e.InDB().SelectMany(e => e.Holidays)
            .Where(h => h.Date.DayOfWeek != DayOfWeek.Saturday && h.Date.DayOfWeek != DayOfWeek.Sunday)
            .Select(h => h.Date);

        var current = Database.Query<DayPlanEntity>()
            .Where(dp => (holidays.Contains(dp.Date) || dp.IsHolidayFromCalendar) && (user == null || dp.User.Is(user)))
            .ToList();

        var disabledUsers = Database.Query<UserEntity>().Where(a => a.DisabledOn != null).Select(u => KeyValuePair.Create(u.ToLite(), u.DisabledOn!.Value)).ToDictionaryEx();

        var should = Database.Query<UserEntity>().Where(u => u.Mixin<UserWorkLogMixin>().Contract != null && u.State == UserState.Active && (user == null || u.Is(user)))
            .SelectMany(u => holidays.Select(h => new DayPlanEntity
            {
                User = u.ToLite(),
                Date = h,
                IsHolidayFromCalendar = true,
                AvailableTime = u.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay,
            })).ToList();

        using (Transaction tr = new Transaction())
        {
            Synchronizer.Synchronize(
                  newDictionary: should.ToDictionary(n => (n.Date, n.User)),
                  oldDictionary: current.ToDictionary(o => (o.Date, o.User)),

                  createNew: (k, n) =>
                  {
                      n.Execute(DayPlanOperation.Save);
                  },

                  removeOld: (k, o) =>
                  {
                      var disabled = disabledUsers.TryGetS(k.User);
                      if (disabled != null && k.Date < disabled.ToDateOnly())
                          return;

                      if (o.Date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
                          o.Delete(DayPlanOperation.Delete);
                      else
                      {
                          o.IsHolidayFromCalendar = false;
                          o.Execute(DayPlanOperation.Save);
                      }
                  },

                  merge: (k, n, o) =>
                  {
                      o.IsHolidayFromCalendar = true;
                      o.DomainPlans.Clear();
                      o.Execute(DayPlanOperation.Save);
                  });
            tr.Commit();
        }
    }

    public static async Task<string> SyncOutlookEvents(string reqToken, CancellationToken token)
    {
        if (UserAzureADMixin.CurrentOID == null)
            return "Current user has no OID";

        var events = await MicrosoftGraphCalendar.SyncOutlookVacations(reqToken, token);
        var user = UserEntity.Current.Retrieve();

        var averageWorkDay = user.Mixin<UserWorkLogMixin>().Contract!.Retrieve().AverageWorkDay;

        using (AuthLogic.Disable())
        using (Transaction tr = new Transaction())
        {
            var vacations = events.Where(e => e.IsFullDay).Distinct().ToList();

            var vacationDates = vacations.SelectMany(a => a.Start.ToDateOnly().To(a.End.ToDateOnly()).Where(d => d.DayOfWeek != DayOfWeek.Saturday && d.DayOfWeek != DayOfWeek.Sunday)).ToList();

            var current = Database.Query<DayPlanEntity>()
                .Where(dp => dp.User.Is(user) && (dp.OutlookAbsenceTime > 0 || vacationDates.Contains(dp.Date)))
                .ToList();

            var should = vacationDates.Select(d => new DayPlanEntity
            {
                User = user.ToLite(),
                Date = d,
                OutlookAbsenceTime = averageWorkDay,
                AvailableTime = averageWorkDay,
            }).ToList();

            List<(DateOnly date, VacationChange change)> changes = new List<(DateOnly date, VacationChange change)>();

            Synchronizer.Synchronize(
                  newDictionary: should.ToDictionaryEx(n => n.Date),
                  oldDictionary: current.ToDictionaryEx(o => o.Date),

                  createNew: (k, n) =>
                  {
                      changes.Add((n.Date, VacationChange.Inserted));
                      n.Execute(DayPlanOperation.Save);
                  },

                  removeOld: (k, o) =>
                  {
                      changes.Add((o.Date, VacationChange.Deleted));
                      if (k < user.DisabledOn.ToDateOnly())
                          return;

                      if (o.Date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
                          o.Delete(DayPlanOperation.Delete);
                      else
                      {
                          o.OutlookAbsenceTime = 0;
                          o.Execute(DayPlanOperation.Save);
                      }
                  },

                  merge: (k, n, o) =>
                  {
                      var oldValue = o.OutlookAbsenceTime;
                      o.OutlookAbsenceTime = n.OutlookAbsenceTime;
                      o.OtherAbsenceTime = 0;
                      if (o.IsGraphModified)
                      {
                          if (o.IsHolidayFromCalendar)
                              o.OutlookAbsenceTime = 0;
                          else if (oldValue == 0 && o.OutlookAbsenceTime > 0)
                              changes.Add((n.Date, VacationChange.Inserted));
                          else if (oldValue > 0 && o.OutlookAbsenceTime == 0)
                              changes.Add((n.Date, VacationChange.Deleted));
                          else
                              changes.Add((n.Date, VacationChange.Updated));
                          o.Execute(DayPlanOperation.Save);
                      }
                      else
                          changes.Add((n.Date, VacationChange.NoChange));
                  });

            var message = ResourcePlanMessage.OutlookVacationsAreSyncedWithYourPlan.NiceToString() + "\n" +
                changes.OrderBy(d => d.date).Select(d => $"{d.date.ToShortDateString()} {d.change.NiceToString()}").ToString("\n");

            return tr.Commit(message);
        }
    }
}

