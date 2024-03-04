using Meros.WorkLogs;
using Signum.Authorization;
using Signum.Mailing;
using Signum.Mailing.Templates;
using Signum.Processes;
using Signum.Scheduler;
using Signum.UserAssets.Queries;

namespace Meros.WorkLogs;

public static class WorkLogReminderLogic
{
    [AutoExpressionField]
    public static WorkLogReminderEntity? WorkLogReminder(this UserEntity user) =>
        As.Expression(() => Database.Query<WorkLogReminderEntity>().SingleOrDefault(c => c.User.Is(user)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            EmailModelLogic.RegisterEmailModel<WorkLogReminderEmailModelWeek>(() => CreateStandardMailTemplate("Meros.WorkLogs.WorkLogReminderEmailByWeek.html"));

            sb.Include<WorkLogReminderEntity>()
                .WithExpressionFrom((UserEntity u) => u.WorkLogReminder())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.ReminderLevel,
                    e.MinimumContractPercantage,
                    e.StartDate,
                });

            sb.Include<WorkLogReminderChangeEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Configuration,
                    e.PreviousStartDate,
                    e.NewStartDate,
                    e.Comment

                });

            new Graph<UserEntity>.Execute(WorkLogUserOperation.CheckWorkLogs)
            {
                CanExecute = u =>
                u.State.InState(UserState.Active) ??
                (u.Mixin<UserWorkLogMixin>().Contract == null ? ValidationMessage._0IsNotSet.NiceToString(ModifiableEntity.NicePropertyName((UserWorkLogMixin um) => um.Contract)) :
                null),
                Execute = (e, _) =>
                {
                    var check = e.WorkLogReminder() ??
                    e.ConstructFrom(WorkLogReminderOperation.CreateWorkLogReminderFromUser);

                    check.Execute(WorkLogReminderOperation.CheckWorkLogs);
                },
            }.Register();

            SimpleTaskLogic.Register(WorkLogReminderTask.CheckWorkLogs, (ctx) =>
            {
                var actualworklogs = Database.Query<UserEntity>().Where(user =>
                user.Mixin<UserWorkLogMixin>().Contract != null &&
                user.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay > 0 &&
                user.State == UserState.Active)
                .ToList();

                var pkg = new PackageEntity().CreateLines(actualworklogs);

                return WorkLogReminderProcessAlgorithm.CheckWorkLogs.Create(pkg).Execute(ProcessOperation.Execute).ToLite();
            });
            ProcessLogic.Register(WorkLogReminderProcessAlgorithm.CheckWorkLogs, new PackageExecuteAlgorithm<UserEntity>(WorkLogUserOperation.CheckWorkLogs));

            WorkLogReminderGraph.Register();
            WorkLogReminderChangeGraph.Register();
        }
    }

    public class WorkLogReminderGraph : Graph<WorkLogReminderEntity>
    {
        public static void Register()
        {
            new ConstructFrom<UserEntity>(WorkLogReminderOperation.CreateWorkLogReminderFromUser)
            {
                CanConstruct = user => user.Mixin<UserWorkLogMixin>().Contract == null ? ValidationMessage._0IsNotSet.NiceToString(ModifiableEntity.NicePropertyName((UserWorkLogMixin um) => um.Contract)) : null,
                Construct = (user, _) => new WorkLogReminderEntity()
                {
                    User = user.ToLite(),
                    StartDate = Clock.Now.ToDateOnly(),
                    ReminderLevel = 0,
                    MinimumContractPercantage = 0.9m,
                }.Execute(WorkLogReminderOperation.Save)
            }.Register();


            new Execute(WorkLogReminderOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Execute(WorkLogReminderOperation.CheckWorkLogs)
            {
                Execute = (wlrc, _) =>
                {
                    CheckWorkLogsForWeek(wlrc);
                },
            }.Register();


            new Delete(WorkLogReminderOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }

    public class WorkLogReminderChangeGraph : Graph<WorkLogReminderChangeEntity>
    {
        public static void Register()
        {
            new Execute(WorkLogReminderChangeOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (wlce, _) =>
                {
                    var config = Database.Retrieve<WorkLogReminderEntity>(wlce.Configuration.Id);
                    using (OperationLogic.AllowSave<WorkLogReminderEntity>())
                    {
                        config.StartDate = wlce.NewStartDate;
                        config.Save();
                    }
                    wlce.PreviousStartDate = wlce.NewStartDate;
                    wlce.Save();
                },
            }.Register();

            new Delete(WorkLogReminderChangeOperation.Delete)
            {
                Delete = (wlce, _) =>
                {
                    var config = Database.Retrieve<WorkLogReminderEntity>(wlce.Configuration.Id);
                    using (OperationLogic.AllowSave<WorkLogReminderEntity>())
                    {
                        config.Save();
                    }
                    wlce.Delete();
                },

            }.Register();
        }
    }

    static bool IsWeekend(this DayOfWeek dayOfWeek)
    {
        return dayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday;
    }

    private static void CheckWorkLogsForWeek(WorkLogReminderEntity wlrc)
    {
        //if 0, should not further check 
        decimal? percentage = wlrc.MinimumContractPercantage;
        if (percentage == 0)
        {
            wlrc.StartDate = Clock.Now.ToDateOnly();
            wlrc.Save();
            return;
        }

        decimal awd = wlrc.User!.InDB(u => u.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay);

        var maxDate = Clock.Today.AddDays(-wlrc.CheckDistance);
        DateOnly firstMonday = wlrc.StartDate.WeekStart(DayOfWeek.Monday);
        var workLogs = Database.Query<WorkLogEntity>()
                .Where(wl => firstMonday <= wl.Date && wl.Date <= maxDate && wl.User.Is(wlrc.User))
                .GroupBy(wl => wl.Date)
                .Select(gr => KeyValuePair.Create(gr.Key, new { duration = gr.Sum(a => a.Duration), locked = gr.First().Locked() }))
                .ToDictionaryEx();

        var daysLockStatus = Database.Query<UserDayStateEntity>().Where(ud => ud.User.Is(wlrc.User) && firstMonday <= ud.Date && ud.Date <= maxDate).ToDictionary(ud => ud.Date);

        List<DateDuration> incompleteWorkingWeeks = new List<DateDuration>();
        for (DateOnly monday = firstMonday; monday <= maxDate; monday = monday.AddDays(7))
        {
            DateOnly endWeek = monday.AddDays(6);
            if (maxDate < endWeek)
                endWeek = maxDate;

            var weekStart = monday < wlrc.StartDate ? wlrc.StartDate : monday;

            var week = weekStart.WeekNumber();
            var days = weekStart.To(endWeek.AddDays(1))
                        .Select(d => {
                            var duration = workLogs.TryGetC(d)?.duration ?? 0;
                            var locked = d.DayOfWeek.IsWeekend() && duration == 0 ? true : daysLockStatus.TryGetC(d)?.Locked ?? false;
                            return new DateDuration
                            {
                                Date = d,
                                Duration = duration,
                                Week = week,
                                NotLocked = !locked
                            };
                            })
                        .ToList();

            if (days.Where(a => a.Date.DayOfWeek.IsWeekend()).All(a => a.Duration == 0))
                days.RemoveAll(a => a.Date.DayOfWeek.IsWeekend());

            var numDays = days.Count(a => !a.Date.DayOfWeek.IsWeekend());
            if(numDays > 0)
            {
                var avgWorkOnDays = days.Sum(a => a.Duration) / numDays;
                if (avgWorkOnDays < awd * percentage || days.Any(d => d.NotLocked))
                    incompleteWorkingWeeks.AddRange(days);
            }
        }

        var newStartDate = (incompleteWorkingWeeks.Any() ? incompleteWorkingWeeks.Min(dd => dd.Date) : maxDate).WeekStart(DayOfWeek.Monday); /*People with 20h contract could work only Mon and Tue*/
        if (newStartDate > wlrc.StartDate)
            wlrc.StartDate = newStartDate;

        var oldReminderLevel = wlrc.ReminderLevel;
        wlrc.ReminderLevel = CalculateReminderLevel(wlrc.StartDate.DaysTo(Clock.Today) - wlrc.CheckDistance);
        wlrc.Save();
        if (incompleteWorkingWeeks.Any() && wlrc.ReminderLevel != oldReminderLevel)
        {
            var missingWeeks = incompleteWorkingWeeks.GroupBy(a => a.Week).Select(gr => new MissingWeek
            {
                Week = gr.Key,
                WeekDuration = gr.Sum(a => a.Duration),
                Contract = gr.Count() * awd,
                DurationHasProblem = gr.Sum(a => a.Duration) < gr.Count() * awd * percentage,
                Dates = gr.ToList(),
                NotLocked = gr.Count(a => a.NotLocked)
            }).ToList();
            new WorkLogReminderEmailModelWeek(wlrc, missingWeeks).SendMailAsync();
        }
    }
    static int CalculateReminderLevel(int daysBetween)
    {
        if (daysBetween <= 0)
            return 0;

        if (daysBetween <= 3)
            return 1;

        if (daysBetween <= 6)
            return 2;

        if (daysBetween <= 14)
            return 3;

        return 4 + (daysBetween - 14) / 14;
    }
    static EmailTemplateEntity CreateStandardMailTemplate(string manifest) => new EmailTemplateEntity
    {
        DisableAuthorization = true,
        Recipients =
        {
            new EmailTemplateRecipientEmbedded
            {
                Kind = EmailRecipientKind.To,
                Token = new QueryTokenEmbedded($"Entity.{nameof(WorkLogReminderEntity.User)}.{nameof(UserEntity.EmailOwnerData)}"),

            }
        },
        MessageFormat = EmailMessageFormat.HtmlComplex,
        Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
        {
            Subject = $"Missing WorkLogs (@[Entity.ReminderLevel] reminder)",
            Text = Encoding.UTF8.GetString(typeof(WorkLogReminderLogic).Assembly.GetManifestResourceStream(manifest)!.ReadAllBytes()),
        }).ToMList()
    };
}
public class DateDuration
{
    public decimal Duration { get; set; }
    public DateOnly Date { get; set; }
    public int Week { get; set; }
    public bool NotLocked { get; set; }

    public override string ToString() => $"{Date.ToIsoString()} => {Duration:0.00}";
}

public class MissingWeek 
{
    public int Week { get; set; }
    
    public decimal WeekDuration { get; set; }
    
    public decimal Contract { get; set; }

    public bool DurationHasProblem { get; set; }

    public int NotLocked { get; set; }

    public List<DateDuration> Dates { get; set; }
}

public class WorkLogReminderEmailModelWeek : EmailModel<WorkLogReminderEntity>
{
    public List<MissingWeek> MissingWeeks { get; set; }
    public decimal Percent { get; set; }
    public WorkLogReminderEmailModelWeek(WorkLogReminderEntity entity, List<MissingWeek> missingWeeks) : base(entity)
    {
        MissingWeeks = missingWeeks;
        Percent = (decimal)(entity.MinimumContractPercantage! * 100);
    }
}
