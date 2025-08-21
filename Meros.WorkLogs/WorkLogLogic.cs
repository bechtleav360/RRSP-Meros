using Meros.Project.Customers;
using Meros.WorkLogs.Documents;
using Meros.WorkLogs.Scripts;
using Meros.Tasks;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Calendar;
using Signum.Scheduler;
using Signum.Utilities.DataStructures;
using Meros.Project.Orders;
using Meros.Project;
using System;
using Signum.Word;
using System.Collections.Frozen;
using Signum.API;
namespace Meros.WorkLogs;

public static class WorkLogLogic
{
    static Func<bool> getWarningConfig = null!;
    public static bool WorkLogWarningConfig
    {
        get { return getWarningConfig(); }
    }

    [AutoExpressionField]
    public static OrderPositionType OrderPositionType(this WorkLogEntity wl) =>
        As.Expression(() => (wl.Billable == null ? Project.Orders.OrderPositionType.NotBillable : wl.Billable.OrderPosition.Entity.Type.Type).InSql());

    [AutoExpressionField]
    public static BillingTypeEntity? BillingType(this WorkLogEntity entity) =>
        As.Expression(() => entity.Billable!.OrderPosition.Entity.Type);

    [AutoExpressionField]
    public static DateTime? MyLastWorkLog(this TaskEntity task) =>
        As.Expression(() => task.WorkLogs().Where(a => a.User.Is(UserEntity.Current)).DisableQueryFilter().Max(a => (DateTime?)a.CreationDate));

    [AutoExpressionField]
    public static DateTime? MyLastTransition(this TaskEntity task) =>
        As.Expression(() => task.TaskTransitions().Where(a => a.User.Is(UserEntity.Current)).DisableQueryFilter().Max(a => (DateTime?)a.CreationDate));

    [AutoExpressionField]
    public static DateTime? MyLastDate(this TaskEntity task) =>
        As.Expression(() => (from t in Database.Query<TaskEntity>().DisableQueryFilter()
                             where t.Is(task)
                             select new
                             {
                                 lastWL = t.MyLastWorkLog(),
                                 lastTrans = t.MyLastTransition()
                             } into a
                             select a.lastWL > a.lastTrans ? a.lastWL : a.lastTrans ?? a.lastWL)
                             .SingleOrDefaultEx()); //Performance tunning to avoid duplications of Max

    [AutoExpressionField]
    public static IQueryable<WorkLogEntity> WorkLogsIncludingFicticious(this TaskEntity task) =>
        As.Expression(() => Database.Query<WorkLogEntity>().Where(wl => wl.Task.Is(task)));

    [AutoExpressionField]
    public static IQueryable<WorkLogEntity> WorkLogs(this TaskEntity task) =>
        As.Expression(() => Database.Query<WorkLogEntity>().Where(wl => wl.Task.Is(task) && !wl.IsFicticious));

    [AutoExpressionField]
    public static IQueryable<WorkLogEntity> WorkLogsRecursive(this TaskEntity task) =>
        As.Expression(() => Database.Query<WorkLogEntity>().Where(wl => task.Project.Is(wl.Task.Entity.Project) && 
            (bool)wl.Task.Entity.Route.IsDescendantOf(task.Route) && !wl.IsFicticious));

    [AutoExpressionField]
    public static decimal WorkedHours(this TaskEntity task) =>
        As.Expression(() => task.WorkLogs().Sum(a => a.Duration));

    [AutoExpressionField]
    public static decimal WorkedHoursRecursive(this TaskEntity task) =>
        As.Expression(() => task.WorkLogsRecursive().Sum(a => a.Duration));

    [AutoExpressionField]
    public static IQueryable<WorkLogEntity> WorkLogs(this UserEntity u) =>
        As.Expression(() => Database.Query<WorkLogEntity>().Where(wl => wl.User.Is(u)));

    [AutoExpressionField]
    public static decimal? Cost(this WorkLogEntity wl) =>
        As.Expression(() => wl.Billable != null ? wl.Duration * wl.Billable.OrderPosition.Entity.PricePerHour! : null);

    [AutoExpressionField]
    public static decimal BillableTime(this WorkLogEntity wl) =>
        As.Expression(() => wl.Billable != null && wl.Billable.OrderPosition.Entity.Type.Type == Project.Orders.OrderPositionType.Billable ? wl.Duration : 0);

    [AutoExpressionField]
    public static decimal MicroMacroTime(this WorkLogEntity wl) =>
        As.Expression(() => wl.Billable != null && wl.Billable.OrderPosition.Entity.Type.Type == Project.Orders.OrderPositionType.MicroMacro ? wl.Duration : 0);

    [AutoExpressionField]
    public static decimal IBOFTime(this WorkLogEntity wl) =>
        As.Expression(() => wl.Billable != null && wl.Billable.OrderPosition.Entity.Type.Type == Project.Orders.OrderPositionType.IBOF ? wl.Duration : 0);

    [AutoExpressionField]
    public static IQueryable<WorkLogEntity> BillableWorkLogs(this OrderPositionEntity op) =>
        As.Expression(() => Database.Query<WorkLogEntity>().Where(bl => bl.Billable!.OrderPosition.Is(op)));

    [AutoExpressionField]
    public static IQueryable<WorkLogEntity> BillableWorkLogs(this OrderProjectEntity op) =>
        As.Expression(() => Database.Query<WorkLogEntity>().Where(bl => bl.Billable!.OrderPosition.Entity.Order.Is(op)));

    [AutoExpressionField]
    public static decimal Difference(this WorkLogEntity wl) =>
        As.Expression(() => wl.IsFicticious ? wl.Duration : 0);

    [AutoExpressionField]
    public static WorkLogEntity? LastBillableWorkLog(this OrderPositionEntity op) =>
    As.Expression(() => op.BillableWorkLogs().OrderByDescending(a => a.Date).ThenBy(a => a.StartTime).FirstOrDefault());


    [AutoExpressionField]
    public static bool Locked(this WorkLogEntity e) =>
        As.Expression(() => Database.Query<UserDayStateEntity>().Any(ds => ds.User.Is(e.User) && ds.Date == e.Date && ds.Locked));

    [AutoExpressionField]
    public static UserDayStateEntity? DayState(this WorkLogEntity e) =>
        As.Expression(() => Database.Query<UserDayStateEntity>().Where(ds => ds.User.Is(e.User) && ds.Date == e.Date).FirstOrDefault());


    [AutoExpressionField]
    public static IQueryable<WorkLogEntity> WorkLogs(this UserDayStateEntity e) =>
        As.Expression(() => Database.Query<WorkLogEntity>().Where(a => a.User.Is(e.User) && a.Date == e.Date));

    [AutoExpressionField]
    public static decimal ThisYearBillableAndProductive(this UserEntity e) =>
        As.Expression(() => e.WorkLogs().Where(wl => wl.Date.YearStart() == Clock.Today.YearStart() && wl.Billable != null && 
            (wl.Billable.OrderPosition.Entity.Type.Type == Project.Orders.OrderPositionType.Billable || wl.Billable.OrderPosition.Entity.Type.Type == Project.Orders.OrderPositionType.MicroMacro))
            .Sum(wl => wl.Duration));

    [AutoExpressionField]
    public static decimal CurrentProgress(this UserEntity e) =>
        As.Expression(() => e.Mixin<UserWorkLogMixin>().Contract != null && e.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay > 0 ?
            e.ThisYearBillableAndProductive() / (5 * Clock.Now.WeekNumber() * e.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay)
            : 0);

    [AutoExpressionField]
    public static bool HasRejectedWorkLogs(this UserEntity u) => 
        As.Expression(() => u.WorkLogs().Any(wl => wl.Date > Clock.Today.AddMonths(-3) && wl.State == WorkLogState.Rejected));

    [AutoExpressionField]
    public static bool HasFictitious(this WorkLogEntity entity) => 
        As.Expression(() => Database.Query<WorkLogEntity>().Any(wl => wl.FicticiousFrom.Is(entity)));

    public static ResetLazy<FrozenDictionary<Lite<UserEntity>, List<Lite<UserEntity>>>> SupervisedUsersCache = null!;

    public static void Start(SchemaBuilder sb, Func<bool> getDisplayWarningConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(UserEntity), typeof(UserWorkLogMixin));

            getWarningConfig = getDisplayWarningConfig;

            sb.Include<WorkLogEntity>()
                .WithExpressionFrom((TaskEntity t) => t.WorkLogs())
                .WithExpressionFrom((TaskEntity t) => t.WorkLogsIncludingFicticious())
                .WithExpressionFrom((UserEntity t) => t.WorkLogs())
                .WithExpressionFrom((OrderPositionEntity op) => op.BillableWorkLogs())
                .WithExpressionFrom((OrderProjectEntity op) => op.BillableWorkLogs())
                .WithExpressionFrom((UserDayStateEntity uds) => uds.WorkLogs())
                .WithExpressionTo(wl => wl.DayState())
                .WithIndex(a => new { a.User, a.Task }, null, a => new { a.CreationDate })
                .WithIndex(a => new { a.User, a.Date })
                .WithIndex(a => new { a.EventInfo!.EventSeriesMasterID })
                .WithIndex(a => new { a.EventInfo!.EventID })
                .WithIndex(a => new { a.EventInfo!.ICalUId })
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Date,
                    Locked = e.Locked(),
                    e.State,
                    e.StartTime,
                    e.EndTime,
                    e.Duration,
                    e.User,
                    e.Task,
                    e.Task!.Entity.Project,
                    e.Comment
                });

            As.ReplaceExpression((OrderPositionEntity op) => op.ConsumedTime(), op => op.BillableWorkLogs().Sum(bh => bh.Duration) + op.ExternalConsumedTime());

            As.ReplaceExpression((OrderPositionEntity op) => op.BilledTime(), op => op.BillableWorkLogs().Where(bl => bl.Billable!.Document != null).Sum(bh => bh.Duration) +
                op.ExternalBillableConcepts().Where(ebc => ebc.BilledOn.HasValue).Sum(ebc => ebc.TotalHours));

            As.ReplaceExpression((OrderPositionEntity op) => op.InternalConsumedTime(), op => op.BillableWorkLogs().Sum(bh => bh.Duration));

            As.ReplaceExpression((OrderPositionEntity op) => op.InternalBilledTime(), op => op.BillableWorkLogs().Where(bl => bl.Billable!.Document != null).Sum(bh => bh.Duration));

            TaskLogic.RegisteredTaskInfoExtensions.Add("workLogs", t => Schema.Current.IsAllowed(typeof(WorkLogEntity), true).HasText() ? null : t.WorkLogs().Sum(a => a.Duration));

            SimpleTaskLogic.Register(SpecialResourceTask.ClearExpiredSpecialResource, stc =>
            {
                Database.Query<UserEntity>()
                .Where(u => u.State == UserState.Active && u.Mixin<UserWorkLogMixin>().SpecialResourceEndDate.HasValue && u.Mixin<UserWorkLogMixin>().SpecialResourceEndDate!.Value < Clock.Today)
                .UnsafeUpdate(u => u.Mixin<UserWorkLogMixin>().SpecialResource, u => null);
                return null;
            });

            BoardController.GetFilter = httpContext =>
            {
                var onlyBillable = httpContext.Request.Query["onlyBillable"].Only()?.ToBool();

                if (onlyBillable == true)
                    return t => t.ApplicableRule(null)!.ThenOrderPosition != null;


                if (onlyBillable == false)
                    return t => t.ApplicableRule(null)!.ThenOrderPosition == null;

                return t => true; ;
            };

            TaskLogic.BudgetExceeds = t =>
            {
                if (t.Budget == null)
                    return false;

                return t.WorkLogs().Sum(w => w.Duration) > t.Budget.Hours;
            };

            TaskLogic.BillableChange = (t, args) =>
            {
                var bcb = args.TryGetArgS<BillableChangeBehaviour>();
                if (bcb != null)
                {
                    using (AuthLogic.Disable())
                    {
                        var oldTask = t.ToLite().Retrieve();
                        var newRule = t.MyApplicableRule();
                        var oldRule = oldTask.MyApplicableRule();
                        if (!oldRule.Is(newRule) && t.WorkLogs().Any())
                        {
                            if (bcb.Value == BillableChangeBehaviour.Ask)
                                throw new InvalidOperationException("BillableChangeBehaviour: " + BillableChangeMessage.TheTaskWas0ButNowIs1WhatDoYouWantToDo.NiceToString(
                                    " ".Combine(oldRule?.ToString() ?? BillableChangeMessage.None.NiceToString()),
                                    " ".Combine(newRule?.ToString() ?? BillableChangeMessage.None.NiceToString())
                                    ));

                            t.Save();

                            if (bcb == BillableChangeBehaviour.ModifyEveryWorkLogs ||
                                bcb == BillableChangeBehaviour.ModifyOnlyOpenWorkLogs ||
                                bcb == BillableChangeBehaviour.ModifyWorkLogsNotAlreadyBilled)
                            {
                                var wls =
                                bcb == BillableChangeBehaviour.ModifyEveryWorkLogs ? t.WorkLogsIncludingFicticious() :
                                bcb == BillableChangeBehaviour.ModifyOnlyOpenWorkLogs ? t.WorkLogsIncludingFicticious().Where(a => a.Date >= Clock.Today.MonthStart().AddMonths(-1)) :
                                bcb == BillableChangeBehaviour.ModifyWorkLogsNotAlreadyBilled ? t.WorkLogsIncludingFicticious().Where(a => a.Billable!.Document == null) :
                                throw new UnexpectedValueException(bcb);

                                foreach (var bl in wls)
                                {
                                    bl.Execute(WorkLogOperation.RecalculateBillable);
                                }
                            }
                        }
                    }
                }
            };

            new Graph<TaskEntity>.ConstructFromMany<WorkLogEntity>(WorkLogOperation.SetBillableLabelAndRecalculate)
            {
                Construct = (wls, args) =>
                {
                    var worklogs = wls.RetrieveList();

                    var tasks = worklogs.Select(a => a.Task).Distinct().ToList();

                    if (tasks.Count != 1)
                        throw new ApplicationException(TaskMessage.TheWorkLogsBelongToDifferentTasks0.NiceToString(tasks.ToString(", ")));

                    var task = tasks.SingleEx().Retrieve();

                    var label = args.TryGetArgC<Lite<LabelEntity>>()?.Retrieve();

                    if (label != null)
                    {
                        if (!label.Project.Is(task.Project))
                            throw new InvalidOperationException($"Label {label} is not from {label.Project}");

                        if (label.Type == null || label.Type.Kind != LabelKind.Billable)
                            throw new InvalidOperationException($"Label {label} is not of type Billable");
                    }

                    task.Labels.RemoveAll(a => a.Type?.Kind == LabelKind.Billable);

                    if (label != null)
                        task.Labels.Add(label);

                    using (TypeAuthLogic.OverrideTypeAllowed<TaskEntity>(a => a.WithoutCondition(SyncCondition.FullSynchronization)))
                    {
                        task.Save();
                    }


                    var proj = task.Project.Retrieve();
                    if (proj.Mixin<ProjectTaskMixin>().SyncIntegration != null)
                    {
                        if (proj.Mixin<ProjectTaskMixin>().SyncIntegration!.SynchronizationType == ProjectSynchronizationType.TFS)
                        {
                            var tfsSync = new TFSSynchronizer(task.Project);

                            tfsSync.SetAndRemoveLabels(task, label, proj.Labels().Where(a => a.Type!.Kind == LabelKind.Billable).ToList());
                        }
                        else
                            throw new NotImplementedException();
                    }

                    foreach (var item in worklogs)
                    {
                        item.Execute(WorkLogOperation.RecalculateBillable);
                    }

                    return null;
                }
            }.Register();


            new Graph<HolidayCalendarEntity>.Execute(WorkLogOperation.SyncWorkPlans)
            {
                Execute = (e, args) =>
                {
                    var syncPlanModel = args![0] as SyncWorkPlanModel;
                    SyncWorkLog(e, syncPlanModel!.Task, syncPlanModel.CreationDate, syncPlanModel.MinDate);
                },
            }.Register();

            PermissionLogic.RegisterTypes(typeof(WorklogPermission));

            AlertLogic.RegisterAlertType(WorkLogAlert.WorkLogCreatedForYour, WorkLogAlertMessage.TargetHasBeenCreatedForYour);
            AlertLogic.RegisterAlertType(WorkLogAlert.WorkLogModifiedForYour);
            AlertLogic.RegisterAlertType(WorkLogAlert.WorkLogDeletedForYour, WorkLogAlertMessage.Target0HasBeenDeletedForYour);
            AlertLogic.RegisterAlertType(WorkLogAlert.WorkLogRejected, WorkLogAlertMessage.TargetHasBeenRejected);

            QueryLogic.Expressions.Register((WorkLogEntity wl) => wl.BillableTime(), OrderMessage.BillableTime).ForceUnit = "hrs";
            QueryLogic.Expressions.Register((WorkLogEntity wl) => wl.MicroMacroTime(), OrderMessage.MicroMacroTime).ForceUnit = "hrs";
            QueryLogic.Expressions.Register((WorkLogEntity wl) => wl.IBOFTime(), OrderMessage.IBOFTime).ForceUnit = "hrs";
            QueryLogic.Expressions.Register((WorkLogEntity bl) => bl.Cost(), OrderMessage.Cost).ForceUnit = "€";
            QueryLogic.Expressions.Register((WorkLogEntity bl) => bl.Difference(), OrderMessage.Difference);
            QueryLogic.Expressions.Register((WorkLogEntity wl) => wl.OrderPositionType());
            QueryLogic.Expressions.Register((WorkLogEntity wl) => wl.BillingType()).Do(ex =>
            {
                ex.ForceIsAllowed = () => Schema.Current.IsAllowed(typeof(BillingTypeEntity), true);
                ex.ForceImplementations = new Box<Implementations?>(Implementations.By(typeof(BillingTypeEntity)));
            });
            QueryLogic.Expressions.Register((WorkLogEntity wl) => wl.HasFictitious());
            QueryLogic.Expressions.Register((WorkLogEntity wl) => wl.Locked(), WorkLogMessage.Locked);

            QueryLogic.Expressions.Register((UserEntity u) => u.ThisYearBillableAndProductive()).ForceUnit = "hrs";
            QueryLogic.Expressions.Register((UserEntity u) => u.CurrentProgress()).ForceFormat = "p1";
            QueryLogic.Expressions.Register((UserEntity u) => u.HasRejectedWorkLogs());

            QueryLogic.Expressions.Register((OrderPositionEntity op) => op.LastBillableWorkLog(), OrderMessage.LastBillableWorkLog);

            QueryLogic.Expressions.Register((TaskEntity t) => t.MyLastWorkLog());
            QueryLogic.Expressions.Register((TaskEntity t) => t.MyLastTransition());
            QueryLogic.Expressions.Register((TaskEntity t) => t.MyLastDate()).ForceFormat = "G";
            QueryLogic.Expressions.Register((TaskEntity t) => t.WorkLogsRecursive(), WorkLogMessage.WorkLogsRecursive);
            QueryLogic.Expressions.Register((TaskEntity t) => t.WorkedHours(), WorkLogMessage.WorkedHours);
            QueryLogic.Expressions.Register((TaskEntity t) => t.WorkedHoursRecursive(), WorkLogMessage.WorkedHoursRecursive);

            Validator.PropertyValidator((WorkLogEntity w) => w.Comment).StaticPropertyValidation = (wl, pi) =>
            {
                if (string.IsNullOrEmpty(wl.Comment) && wl.LegacyId == null && (wl.Task == null || wl.Task.InDB(a => a.Project.Entity.Mixin<ProjectTaskMixin>().WorkLogCommentMandatory)))
                    return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());
                return null;
            };

            QueryLogic.Queries.Register(BillingQuery.BillableWorkLogDelimitation, () =>
                from e in Database.Query<WorkLogEntity>()
                where e.Billable != null
                select new
                {
                    Entity = e,
                    e.Id,
                    e.Date,
                    e.StartTime,
                    e.EndTime,
                    e.Duration,
                    e.Billable!.OrderPosition,
                    e.User,
                    e.IsFicticious,
                    Difference = e.Difference(),
                    e.Billable!.DelimitationDocument,
                    e.Comment,
                });

            QueryLogic.Queries.Register(BillingQuery.LogsByUserAndDate, () => DynamicQueryCore.Auto(
                from u in Database.Query<UserEntity>()
                where u.Mixin<UserWorkLogMixin>().Contract != null
                from cd in Database.Query<CalendarDayEntity>()
                let wls = Database.Query<WorkLogEntity>().Where(a => a.User.Is(u) && a.Date == cd.Date).Sum(a => a.Duration)
                let bls = Database.Query<WorkLogEntity>().Where(a => a.User.Is(u) && a.Date == cd.Date && a.Billable != null).Sum(a => a.Duration)
                let isWeekend = cd.Date.DayOfWeek == DayOfWeek.Saturday || cd.Date.DayOfWeek == DayOfWeek.Sunday
                let shouldWork = isWeekend ? 0 : u.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay
                let workLocation = Database.Query<WorkLocationLogEntity>().SingleOrDefault(a => a.User.Is(u) && a.Date == cd.Date)
                select new
                {
                    Entity = u,
                    User = u,
                    cd.Date,
                    IsWeekend = isWeekend,
                    ShouldWork = shouldWork,
                    WorkLogs = wls,
                    Overtime = wls - shouldWork,
                    DateWithLogs = wls == 0 ? null : (DateOnly?)cd.Date,
                    BillableWorkLogs = bls,
                    WorkLocation = workLocation == null ? 0 : 1,
                    InOffice = workLocation != null && workLocation.WorkLocation != WorkLocation.Home ? 1 : 0,
                })
                .Column(a => a.WorkLocation, c => { c.OverrideDisplayName = () => WorkLocationLogMessage.WorkLocations.NiceToString(); c.Unit = "days"; })
                .Column(a => a.InOffice, c => { c.OverrideDisplayName = () => WorkLocationLogMessage.AtTheOffice.NiceToString(); c.Unit = "days"; })
                );


            sb.Include<UserContractEntity>()
              .WithSave(UserContractOperation.Save)
              .WithDelete(UserContractOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Name,
                  e.AverageWorkDay,
              });

            sb.Include<SupervisedUserEntity>()
                .WithUniqueIndex(a => new { a.User, a.Supervisor })
              .WithSave(SupervisedUserOperation.Save)
              .WithDelete(SupervisedUserOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.User,
                  e.Supervisor,
              });

            sb.Include<UserDayStateEntity>()
                  .WithSave(UserDayStateOperation.Save)
                  .WithDelete(UserDayStateOperation.Delete)
                  .WithUniqueIndex((UserDayStateEntity ds) => new { ds.User, ds.Date })
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.User,
                      e.Date,
                      e.Locked,
                  });

            SupervisedUsersCache = sb.GlobalLazy(() => Database.Query<SupervisedUserEntity>().GroupToFrozenDictionary(a => a.Supervisor, a => a.User), new InvalidateWith(typeof(SupervisedUserEntity)));

            Schema.Current.EntityEvents<WorkLogEntity>().Saved += (e, args) => ProjectServer.NotifyOnCommit(e.Task.InDB(t => t.Project));
            Schema.Current.EntityEvents<WorkLogEntity>().PreUnsafeDelete += query => { ProjectServer.NotifyOnCommit(query.Select(a => a.Task.Entity.Project).ToArray()); return null; };

            WorkLogGraph.Register();

            QueryAuthLogic.SetMaxAutomaticUpgrade(typeof(UserDayStateEntity), QueryAllowed.EmbeddedOnly);
        }
    }




    [AutoExpressionField]
    public static bool IsSupervised(this Lite<UserEntity> user) => 
        As.Expression(() => !SupervisedUsersCache.Value.ContainsKey(UserEntity.Current) ? false :
            SupervisedUsersCache.Value.GetOrThrow(UserEntity.Current).Contains(user)
    );

    public static (BillableBehaviour behaviour, Lite<OrderPositionEntity>? position) GetApplicableRule(WorkLogEntity wl, TaskEntity task, bool throwOnNotWorkable = true)
    {
        if (!task.Is(wl.Task))
            throw new ArgumentException("task is wrong");

        var rule = task.ApplicableRule(wl.User);

        if (rule == null)
        {
            if (!Database.Query<OrderPositionEntity>().Any(op => op.Order.Entity.Projects.Contains(task.Project)))
                return (BillableBehaviour.Workable, null);

            throw new InvalidOperationException("No applicable Billable Rule found");
        }

        if (rule.ThenBehaviour == BillableBehaviour.NotWorkable && throwOnNotWorkable)
            throw new InvalidOperationException("This task is not workable");

        var op = rule.ThenOrderPosition == null ? null : GetActiveSuccessor(rule.ThenOrderPosition, wl.Duration, wl.Date);

        return (rule.ThenBehaviour, op);
    }

    private static Lite<OrderPositionEntity> GetActiveSuccessor(Lite<OrderPositionEntity> orderPosition, decimal duration, DateOnly workLogDate)
    {
        var op = orderPosition.RetrieveFromCache();
        var o = op.Order.RetrieveFromCache();
        var successor = op.Successor?.RetrieveFromCache();

        if (op.State == OrderPositionState.Closed)
        {
            if (successor != null && (successor.BookableFrom == null || successor.BookableFrom <= workLogDate) && (successor.BookableTo == null || workLogDate <= successor.BookableTo))
                return GetActiveSuccessor(op.Successor!, duration, workLogDate);

            throw new InvalidOperationException("{0} is {1}".FormatWith(orderPosition, OrderPositionState.Closed.NiceToString()));
        }

        if (workLogDate < op.BookableFrom || op.BookableTo < workLogDate)
        {
            if (successor != null && (successor.BookableFrom == null || successor.BookableFrom <= workLogDate) && (successor.BookableTo == null || workLogDate <= successor.BookableTo))
                return GetActiveSuccessor(op.Successor!, duration, workLogDate);

            var from = op.BookableFrom == null ? "" : (ModifiableEntity.NicePropertyName((OrderPositionEntity op) => op.BookableFrom) + ": " + op.BookableFrom.ToString());
            var to = op.BookableTo == null ? "" : (ModifiableEntity.NicePropertyName((OrderPositionEntity op) => op.BookableTo) + ": " + op.BookableTo.ToString());
            var comma = from != "" && to != "" ? ", " : "";
            throw new InvalidOperationException(OrderMessage.Date0IsNotInValidBookableDuration1.NiceToString(workLogDate, $"({from} {comma} {to})"));
        }

        if (op.TotalMaxTime.HasValue)
        {
            var remainingTime = op.TotalMaxTime.Value - op.ConsumedTime();

            if (remainingTime < duration)
            {
                if (successor != null && (successor.BookableFrom == null || successor.BookableFrom <= workLogDate) && (successor.BookableTo == null || workLogDate <= successor.BookableTo))
                    return GetActiveSuccessor(op.Successor!, duration, workLogDate);

                if (op.AvoidBookingOverLimit)
                    throw new InvalidOperationException(OrderMessage.OrderPosition0DoesNotAllowToBookOverTheTimeLimitContact1.NiceToString(op, op.Responsible));
            }
        }

        if (o.AvoidBookingOverLimit && o.MaxCost.HasValue && op.PricePerHour.HasValue)
        {
            var remainingCost = o.MaxCost - o.ConsumedCost();

            var newCost = duration * op.PricePerHour.Value;
            if (remainingCost < newCost)
            {
                if (successor != null && (successor.BookableFrom == null || successor.BookableFrom <= workLogDate) && (successor.BookableTo == null || workLogDate <= successor.BookableTo))
                    return GetActiveSuccessor(op.Successor!, duration, workLogDate);


                throw new InvalidOperationException(OrderMessage.Order0DoesNotAllowToBookOverTheCostLimitContact1.NiceToString(o, op.Responsible));
            }
        }

        return orderPosition;
    }

    public static List<WarningProxy> GetWarnings(WorkLogEntity workLog, TaskEntity task)
    {
        var list = GetWarnings(workLog.User, workLog.Date);

        if (!workLog.IsNew)
            list.RemoveAll(a => a.Lite.Is(workLog));

        list.Add(new WarningProxy(workLog, task.AvoidConsecutiveWorkLimit)
        {
            CustomerGroups = workLog.Billable?.Order.InDB().SelectMany(a => a.Customer.Entity.Groups).ToList()
        });

        return list;
    }

    public static List<WarningProxy> GetWarnings(Lite<UserEntity> user, DateOnly date)
    {
        using (AuthLogic.Disable())
            return Database.Query<WorkLogEntity>()
                .Where(a => a.User.Is(user) && a.Date == date)
                .Select(a => new WarningProxy(
                     a.ToLite(),
                    a.StartTime,
                    a.EndTime,
                    a.Task.Entity.AvoidConsecutiveWorkLimit,
                    a.IsFicticious,
                    a.Warning,
                    a.Billable != null && a.Billable!.OrderPosition.Entity.Type.Type == Project.Orders.OrderPositionType.Billable ? a.Billable!.Order : null
                )
                {
                    CustomerGroups = a.Billable!.Order.Entity.Customer.Entity.Groups.ToList()
                }).ToList();
    }

    public static void SyncWorkLog(HolidayCalendarEntity e, Lite<TaskEntity> task, DateTime creationDate, DateOnly minDate)
    {
        var holidays = e.InDB().SelectMany(e => e.Holidays)
           .Where(h => h.Date.DayOfWeek != DayOfWeek.Saturday && h.Date.DayOfWeek != DayOfWeek.Sunday && h.Date >= minDate);

        var userDays = Database.Query<WorkLogEntity>().Where(wl => holidays.Any(h => h.Date == wl.Date) && wl.Task.Is(task)).Select(wl => new { date = wl.Date, user = wl.User }).ToHashSet();

        var should = Database.Query<UserEntity>().Where(u => u.Mixin<UserWorkLogMixin>().Contract != null && u.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay > 0
                                                        && u.State == UserState.Active)
                .SelectMany(u => holidays.Select(h => new WorkLogEntity
                {
                    User = u.ToLite(),
                    Date = h.Date,
                    Task = task,
                    StartTime = new TimeOnly(8, 0).TruncSeconds(),
                    EndTime = new TimeOnly(8, 0).AddHours((double)u.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay).TruncSeconds(),
                    Comment = h.Name ?? "Feiertag",
                    CreationDate = creationDate,
                }))
                .ToList();

        var finalList = should.Where(hd => !userDays.Contains(new { date = hd.Date, user = hd!.User })).ToList();

        finalList.BulkInsert();
    }

    public class WorkLogGraph : Graph<WorkLogEntity>
    {
        public static void Register()
        {
            new ConstructFrom<WorkLogEntity>(WorkLogOperation.CloneAsFicticious)
            {
                CanConstruct = e => TypeAuthLogic.GetAllowed(typeof(OrderPositionEntity)).MaxUI() >= TypeAllowedBasic.Read ? null :
                  WorkLogMessage.YouHaveNotBillingAccessInThisProject.NiceToString(),
                Construct = (e, args) =>
                {
                    var orderPos = e.Billable?.OrderPosition ?? args.GetArg<Lite<OrderPositionEntity>>();

                    var order = orderPos.InDB(op => op.Order);

                    return new WorkLogEntity
                    {
                        CreationDate = Clock.Now,
                        User = e.User,
                        Task = e.Task,
                        Date = e.Date,
                        StartTime = e.StartTime,
                        EndTime = e.EndTime,
                        Comment = e.Comment,

                        IsFicticious = true,
                        FicticiousFrom = e.ToLite(),
                        Billable = new BillableEmbedded
                        {
                            Order = order,
                            OrderPosition = orderPos,
                            TimeCategory = order.DefaultOrderTimeCategory().ToLite(),
                        },
                    };
                }
            }.Register();

            new Execute(WorkLogOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                CanExecute = wl => CheckWorklogCanModified(wl),
                Execute = (wl, _) =>
                {
                    if (wl.State == WorkLogState.Approved)
                        throw new InvalidOperationException(WorkLogMessage.YouCanNotChangeAnApprovedWorkLog.NiceToString());

                    if (wl.Locked() && !WorklogPermission.EditLockedWorkLogs.IsAuthorized())
                        throw new InvalidOperationException(WorkLogMessage.DayIsLockedSoYouCanNotManipulateAnyWorkLog.NiceToString());

                    if (wl.Date.AddDays(14) < Clock.Today && wl.State != WorkLogState.Rejected && !WorklogPermission.ChangeOldWorkLogs.IsAuthorized())
                        throw new InvalidOperationException(WorkLogMessage.ItsNotPossibleToRecordWorkingHoursThatAreOlderThan2WeeksPleaseContactYourPrincipalOrPracticeLead.NiceToString());

                    var isModified = GraphExplorer.IsGraphModified(wl);
                    var oldWL = wl.IsNew ? null : wl.ToLite().Retrieve();
                    var task = wl.Task.Retrieve();
                    
                    if(task.OnlyAllowedUsers && !task.AllowedUsers.Contains(wl.User))
                        throw new InvalidOperationException(WorkLogMessage.OnlyAllowedUsersCanCreateWorkLogOnSelectedTask.NiceToString());

                    if (task.State != TaskState.Active && !task.Project.RetrieveFromCache().Mixin<ProjectTaskMixin>().AllowCreateWorkLogOnClosedTask)
                        throw new InvalidOperationException(WorkLogMessage.ProjectDoesNotAllowToCreateWorkLogOnClosedTask.NiceToString());

                    if (task.Budget != null)
                    {
                        if (task.Budget?.LimitWorkLogsToBudget == true)
                        {
                            var consumedBudget = AuthLogic.Disable().Using(_ => task.WorkLogs().Where(w => wl.IsNew || !w.Is(wl)).Sum(w => w.Duration)) + wl.DurationMinutes / 60m;
                            if (consumedBudget > task.Budget.Hours)
                            {
                                using (var tr = Transaction.ForceNew())
                                {
                                    task.CreateAlert(TaskAlert.TaskBudgetExceedsLimit, textArguments: new[] { wl.User.ToString() }, recipient: task.Budget.Creator, groupTarget: task.Project);
                                    tr.Commit();
                                }
                                throw new InvalidOperationException(TaskMessage.AssignedWorkLogsDuraitonIsMoreThanBudget.NiceToString());
                            }

                            if ((consumedBudget / task.Budget.Hours) >= 0.8m)
                            {
                                task.CreateAlert(TaskAlert.TaskBudgetWarning, textArguments: new[] { consumedBudget.ToString(), task.Budget.Hours.ToString() }, recipient: task.Budget.Creator, groupTarget: task.Project);
                            }
                        }
                    }

                    if ((WorklogPermission.AssessAllWorkLogs.IsAuthorized() && wl.State != WorkLogState.Approved) || !WorklogPermission.AssessAllWorkLogs.IsAuthorized())
                        wl.State = WorkLogState.Draft;

                    if (isModified)
                    {
                        if (oldWL == null)
                        {
                            if (!wl.User.Is(UserEntity.Current))
                                wl.CreateAlert(WorkLogAlert.WorkLogCreatedForYour, recipient: wl.User);
                        }
                        else
                        {
                            if (!oldWL.User.Is(UserEntity.Current) && wl.User.Is(oldWL.User))
                            {
                                var changes = new[]{
                                    !oldWL.Task.Is(wl.Task) ?
@$"Task Before: {oldWL.Task}
Task After: {wl.Task}" : null,
                                    oldWL.Date != wl.Date  ?
@$"Date Before: {oldWL.Date}
Date After: {wl.Date}" : null,
                                    oldWL.StartTime != wl.StartTime || oldWL.EndTime != wl.EndTime ?
@$"Time Before: {oldWL.StartTime:hh\:mm}-{oldWL.EndTime:hh\:mm}
Time After: {wl.StartTime:hh\:mm}-{wl.EndTime:hh\:mm}" : null,

                                    oldWL.Comment != wl.Comment ?
@$"Comment Before: {oldWL.Comment}
Comment After: {wl.Comment}" : null,
                                    }
                                .Where(a => a != null)
                                .ToString("\n");


                                wl.CreateAlert(WorkLogAlert.WorkLogModifiedForYour, text: "[Target] has been modified for you:\n" + changes, recipient: wl.User);
                            }
                            else
                            {
                                if (!oldWL.User.Is(UserEntity.Current))
                                    wl.CreateAlert(WorkLogAlert.WorkLogModifiedForYour, "[Target] has been modified and is not pointing to you anymore.", recipient: oldWL.User);

                                if (!wl.User.Is(UserEntity.Current)) // -> B
                                    wl.CreateAlert(WorkLogAlert.WorkLogModifiedForYour, "[Target] has been modified and is now pointing to you.", recipient: wl.User);
                            }
                        }
                    }

                    wl.Save();

                    if (oldWL == null || !oldWL.Task.Is(wl.Task) || !oldWL.User.Is(wl.User))
                    {
                        if (oldWL != null && !(oldWL.Billable?.OrderPosition).Is(wl.Billable?.OrderPosition))
                            throw new InvalidOperationException("Unable to change OrderPosition and Task / User at the same time");

                        var position = AuthLogic.Disable().Using(_ => WorkLogLogic.GetApplicableRule(wl, task, throwOnNotWorkable: true).position);

                        if (position != null)
                        {
                            var p = AuthLogic.Disable().Using(_ => position.InDB(o => new { o.Order, o.Order.Entity.Customer.Entity.Mixin<CustomerMixin>().BannedWordsInComments }));

                            if (p.BannedWordsInComments != null)
                            {
                                BannedWordListLogic.AssertWords(p.BannedWordsInComments, wl.Comment);
                            }

                            wl.Billable = new BillableEmbedded()
                            {
                                Order = p.Order,
                                OrderPosition = position!,
                                TimeCategory = p.Order.DefaultOrderTimeCategory().ToLite(),
                            };

                            if (wl.IsFicticious && wl.FicticiousFrom != null)
                            {
                                using (AuthLogic.Disable())
                                {
                                    wl.FicticiousFrom.InDB().UnsafeUpdate(ffwl => ffwl.Billable, ffwl => null);
                                }
                            }

                            wl.Save();
                        }
                        else
                        {
                            wl.Billable = null;
                        }
                    }
                    else
                    {
                        using (AuthLogic.Disable())
                        {
                            var bw = wl.InDB(wl => wl.Billable!.OrderPosition.Entity.Order.Entity.Customer.Entity.Mixin<CustomerMixin>().BannedWordsInComments);

                            if (bw != null)
                                BannedWordListLogic.AssertWords(bw, wl.Comment);
                        }
                    }

                    using (AuthLogic.Disable())
                        WorkLogLogic.GetWarnings(wl, task).FixWarnings();
                    wl.Save();

                },
            }.Register();

            new Execute(WorkLogOperation.CloneForUsers)
            {
                Execute = (e, args) =>
                {

                    var creationDate = args.GetArg<DateTime>();
                    var userList = args.GetArg<List<Lite<UserEntity>>>().Where(u => u.Is(e.User) == false);

                    List<WorkLogEntity> clonedWorkLogs = new List<WorkLogEntity>();

                    foreach (Lite<UserEntity> u in userList)
                    {
                        var clonedWorkLog = new WorkLogEntity()
                        {
                            CreationDate = creationDate,
                            User = u,
                            Comment = e.Comment,
                            Date = e.Date,
                            StartTime = e.StartTime,
                            EndTime = e.EndTime,
                            Task = e.Task,
                        }.Execute(WorkLogOperation.Save);
                    }
                },
            }.Register();

            new Execute(WorkLogOperation.CloneForDates)
            {
                Execute = (e, args) =>
                {
                    var creationDate = args.GetArg<DateTime>();
                    var dates = args.GetArg<List<DateOnly>>().Where(u => u != e.Date);

                    List<WorkLogEntity> clonedWorkLogs = new List<WorkLogEntity>();

                    foreach (DateOnly date in dates)
                    {
                        new WorkLogEntity()
                        {
                            CreationDate = creationDate,
                            User = e.User,
                            Comment = e.Comment,
                            Date = date,
                            StartTime = e.StartTime,
                            EndTime = e.EndTime,
                            Task = e.Task,
                        }.Execute(WorkLogOperation.Save);
                    }
                },
            }.Register();

            new Execute(WorkLogOperation.Approve)
            {
                //CanExecute = wl => CheckWorklogCanAssess(wl, true),

                Execute = (e, args) =>
                {
                    using (AuthLogic.Disable())
                    {
                        e.AssessedBy = UserEntity.Current;
                        e.RejectComment = null;
                        e.State = WorkLogState.Approved;

                        if (!e.User.InDB(u => u.WorkLogs().Any(wl => !wl.Is(e) && wl.Date == e.Date && wl.State != WorkLogState.Approved)))
                            using (OperationLogic.AllowSave<UserDayStateEntity>())
                            {
                                if (e.DayState() == null)
                                {
                                    new UserDayStateEntity
                                    {
                                        User = e.User,
                                        Date = e.Date,
                                        Locked = true,
                                    }.Save();
                                }
                                else if (!e.Locked())
                                {
                                    var ds = e.DayState()!;
                                    ds.Locked = true;
                                    ds.Save();
                                }
                            }

                        e.Save();
                    }
                },
            }.Register();

            new Execute(WorkLogOperation.Reject)
            {
                //CanExecute = wl => CheckWorklogCanAssess(wl, false),

                Execute = (e, args) =>
                {
                    using (AuthLogic.Disable())
                    {
                        var model = args.GetArg<WorkLogAssessmentModel>();
                        e.RejectComment = model.RejectComment;
                        e.AssessedBy = UserEntity.Current;
                        e.State = WorkLogState.Rejected;
                        using (OperationLogic.AllowSave<UserDayStateEntity>())
                        {
                            if (e.Locked())
                            {
                                var ds = e.DayState()!;
                                ds.Locked = false;
                                ds.Save();
                            }
                        }

                        e.Save();
                        e.CreateAlert(WorkLogAlert.WorkLogRejected, recipient: e.User);
                    }
                },
            }.Register();

            new Execute(WorkLogOperation.RecalculateBillable)
            {
                CanExecute = wl => CheckWorklogCanModified(wl, true),
                Execute = (wl, args) =>
                {
                    var task = wl.Task.Retrieve();

                    var position = WorkLogLogic.GetApplicableRule(wl, task, throwOnNotWorkable: true).position;

                    if (position == null)
                        wl.Billable = null;
                    else
                    {
                        var order = position.InDB(p => p.Order);

                        wl.Billable = new BillableEmbedded
                        {
                            Order = order,
                            OrderPosition = position,
                            TimeCategory = order.DefaultOrderTimeCategory().ToLite(),
                        };
                    }

                    wl.Save();
                }
            }.Register();

            new Execute(WorkLogOperation.SetOrderPosition)
            {
                CanExecute = wl => CheckWorklogCanModified(wl, true),
                Execute = (e, args) =>
                {
                    var orderPosition = args.TryGetArgC<Lite<OrderPositionEntity>>();
                    if (orderPosition == null)
                        e.Billable = null;
                    else
                    {
                        var order = orderPosition.InDB(a => a.Order);
                        if (e.Billable == null)
                            e.Billable = new BillableEmbedded();
                        e.Billable.OrderPosition = orderPosition;
                        e.Billable.Order = order;
                        e.Billable.TimeCategory = order.DefaultOrderTimeCategory().ToLite();
                        if (e.Billable.Document != null && !e.Billable.Document.InDB(a => a.Order).Is(order))
                            e.Billable.Document = null;

                        e.Save();
                    }
                },
            }.Register();

            new Execute(WorkLogOperation.AddToDelimitationDocument)
            {
                CanExecute = e => e.Billable == null ? ValidationMessage._0IsNotSet.NiceToString(ModifiableEntity.NicePropertyName(() => e.Billable)) :
                    e.Billable.DelimitationDocument != null ? ValidationMessage._0IsNotSet.NiceToString(ModifiableEntity.NicePropertyName(() => e.Billable!.DelimitationDocument)) : null,
                Execute = (e, args) =>
                {
                    e.Billable!.DelimitationDocument = args.GetArg<Lite<DelimitationDocumentEntity>>();
                    e.Save();
                },
            }.Register();

            new Execute(WorkLogOperation.RemoveFromDelimitationDocument)
            {
                CanExecute = e => e.Billable == null ? ValidationMessage._0IsNotSet.NiceToString(ModifiableEntity.NicePropertyName(() => e.Billable)) :
                    e.Billable.DelimitationDocument == null ? ValidationMessage._0IsNotSet.NiceToString(ModifiableEntity.NicePropertyName(() => e.Billable!.DelimitationDocument)) : null,
                Execute = (e, args) =>
                {
                    e.Billable!.DelimitationDocument = null;
                    e.Save();
                },
            }.Register();

            new Delete(WorkLogOperation.Delete)
            {
                CanDelete = wl => CheckWorklogCanModified(wl),
                Delete = (wl, _) =>
                {
                    if (!wl.User.Is(UserEntity.Current))
                    {
                        wl.CreateAlert(WorkLogAlert.WorkLogDeletedForYour, textArguments: new[] { wl.ToString() }, recipient: wl.User);
                    }

                    wl.Delete();
                    WorkLogLogic.GetWarnings(wl.User, wl.Date).FixWarnings();
                },
            }.Register();
        }

        private static string? CheckWorklogCanAssess(WorkLogEntity wl, bool isApproving)
        {
            if (!isApproving && wl.Billable?.Document != null)
                return WorkLogMessage.WorkLogIsAssignedToBillableDocuments.NiceToString();

            if (isApproving && wl.State == WorkLogState.Approved)
                return WorkLogMessage.AlreadyApproved.NiceToString();

            if (!WorklogPermission.AssessAllWorkLogs.IsAuthorized() && !wl.Task.InDB(t => t.Project).RetrieveFromCache().BillingUsers().Any(bu => bu.Is(UserEntity.Current)))
                return WorkLogMessage.YouHaveNotBillingAccessInThisProject.NiceToString();

            return null;
        }

        private static string? CheckWorklogCanModified(WorkLogEntity wl, bool billingPart = false)
        {
            if (billingPart && TypeAuthLogic.GetAllowed(typeof(OrderPositionEntity)).MaxUI() < TypeAllowedBasic.Write)
                return WorkLogMessage.YouHaveNotBillingAccessInThisProject.NiceToString();

            using (AuthLogic.Disable())
            {
                if (!billingPart && wl.State == WorkLogState.Approved)
                    return WorkLogMessage.YouCanNotChangeAnApprovedWorkLog.NiceToString();

                if (!billingPart && wl.Locked() && !WorklogPermission.EditLockedWorkLogs.IsAuthorized())
                    return WorkLogMessage.DayIsLockedSoYouCanNotManipulateAnyWorkLog.NiceToString();

                var limit = Clock.Today.MonthStart().AddMonths(-2);
                if (wl.Date < limit && !WorklogPermission.ChangeOldWorkLogs.IsAuthorized())
                    return WorkLogMessage.ChangingWorkLogOlderThan0IsNotAllowed.NiceToString(limit.ToShortDateString());

                if (!wl.IsNew)
                {
                    if (wl.Billable?.Document?.InDB(d => d.State >= BillingDocumentState.Generated) == true)
                        return WorkLogMessage.ChangingWorkLogWithGeneratedBillingDocumentIsNotAllowed.NiceToString();

                    if (wl.Billable?.DelimitationDocument?.InDB(a => a.State >= DelimitationDocumentState.Generated) == true)
                        return WorkLogMessage.ChangingWorkLogWithGeneratedDelimitationDocumentIsNotAllowed.NiceToString();
                }
            }

            return null;
        }
    }
}


public class WarningProxy
{
    public WarningProxy(Lite<WorkLogEntity> lite, TimeOnly startTime, TimeOnly endTime, bool avoidConsecutiveTimeLimit, bool isFicticious, DayLogWarning? originalWarning, Lite<OrderProjectEntity>? order)
    {
        Lite = lite;
        StartTime = startTime;
        EndTime = endTime;
        IsFicticious = isFicticious;
        AvoidConsecutiveTimeLimit = avoidConsecutiveTimeLimit;
        OriginalWarning = originalWarning;
        Order = order;
    }

    public WarningProxy(WorkLogEntity entity, bool avoidConsecutiveTimeLimit)
    {
        Lite = entity.ToLiteFat();
        StartTime = entity.StartTime;
        EndTime = entity.EndTime;
        IsFicticious = entity.IsFicticious;
        AvoidConsecutiveTimeLimit = avoidConsecutiveTimeLimit;
        OriginalWarning = entity.Warning;
        Order = entity.Billable?.OrderPosition.InDB(op => op.Type.Type) == OrderPositionType.Billable ? entity.Billable.Order : null;
    }

    public List<CustomerGroupEntity>? CustomerGroups { get; set; }

    public Lite<WorkLogEntity> Lite { get; }
    public bool IsFicticious;

    public TimeOnly StartTime { get; }
    public TimeOnly EndTime { get; }
    public bool AvoidConsecutiveTimeLimit { get; }
    public DayLogWarning? OriginalWarning { get; }
    public DayLogWarning? NewWarning { get; set; }
    public Lite<OrderProjectEntity>? Order { get; set; }

    public Interval<TimeOnly> Interval() => new Interval<TimeOnly>(StartTime, EndTime);

    public override string ToString()
    {
        return new { StartTime, EndTime, OriginalWarning, NewWarning }.ToString()!;
    }

    internal int Index;
}

public static class ConsecutiveLogProxyExtensions
{
    public static void FixWarnings(this List<WarningProxy> proxies)
    {
        CalculateWarnings(proxies.Where(a => a.IsFicticious == false).ToList());

        var allGroups = proxies.Where(a => a.CustomerGroups != null).SelectMany(a => a.CustomerGroups!).Distinct().ToList();

        foreach (var cg in allGroups)
        {
            var compatible = proxies.Where(p => p.CustomerGroups != null && p.CustomerGroups.Contains(cg)).ToList();
            CalculateWarnings(compatible, onlyIfFicticious: true);

            if (compatible.Sum(a => (a.EndTime - a.StartTime).TotalHours) > 10)
                compatible.Where(a => a.NewWarning == null).ToList().ForEach(a => a.NewWarning = DayLogWarning.ExceedsCustomerLimitPerDay);
        }

        var orderGroups = proxies.Where(a => a.Order != null).GroupBy(a => a.Order).ToList();

        foreach (var og in orderGroups)
        {
            CalculateWarnings(og.ToList());
        }

        foreach (var item in proxies)
        {
            if (item.NewWarning != item.OriginalWarning)
            {
                if (item.Lite.EntityOrNull != null)
                    item.Lite.EntityOrNull.Warning = item.NewWarning;
                else
                    item.Lite.InDB().UnsafeUpdate().Set(a => a.Warning, a => item.NewWarning).Execute();
            }
        }
    }

    static void CalculateWarnings(List<WarningProxy> proxies, bool onlyIfFicticious = false)
    {
        WarningProxy? prev = null;
        int index = 1;
        var breaks = new List<double>();

        foreach (var item in proxies.OrderBy(a => a.StartTime))
        {
            if (prev != null)
            {
                if (prev.Interval().Overlaps(item.Interval()))
                {
                    if (!onlyIfFicticious || item.IsFicticious)
                        item.NewWarning = DayLogWarning.Overlapping;
                }

                if (prev.EndTime.AddMinutes(15) <= item.StartTime || prev.AvoidConsecutiveTimeLimit || item.AvoidConsecutiveTimeLimit)
                {
                    index++;
                    breaks.Add((item.StartTime - prev.EndTime).TotalMinutes);
                }
            }

            item.Index = index;
            prev = item;
        }

        var problematicGroups = proxies.Where(a => !a.AvoidConsecutiveTimeLimit).GroupBy(a => a.Index)
            .Where(a => (a.Max(a => a.EndTime) - a.Min(a => a.StartTime)).TotalHours > 6)
            .ToList();

        foreach (var pgr in problematicGroups)
        {
            foreach (var a in pgr)
            {
                if (a.NewWarning == null)
                    if (!onlyIfFicticious || a.IsFicticious)
                        a.NewWarning = DayLogWarning.ExceedsConsecutiveTimeLimit;
            }
        }

        var sumWorkLogs = proxies.Where(a => !a.AvoidConsecutiveTimeLimit).Sum(wl => (wl.EndTime - wl.StartTime).TotalMinutes);

        if (sumWorkLogs > 360)
        {
            if (sumWorkLogs <= 540)
            {
                if (breaks.Sum() < 30)
                    foreach (var a in proxies)
                    {
                        if (a.NewWarning == null)
                            if (!onlyIfFicticious || a.IsFicticious)
                                a.NewWarning = DayLogWarning.ExceedsConsecutiveTimeLimit;
                    }
            }
            else
            {
                if (breaks.Sum() < 45)
                    foreach (var a in proxies)
                    {
                        if (a.NewWarning == null)
                            if (!onlyIfFicticious || a.IsFicticious)
                                a.NewWarning = DayLogWarning.ExceedsConsecutiveTimeLimit;
                    }
            }
        }
    }
}

