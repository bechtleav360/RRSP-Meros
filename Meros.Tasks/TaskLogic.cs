using Microsoft.SqlServer.Types;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Processes;
using Signum.Scheduler;
using Signum.Files;
using Signum.DynamicQuery.Tokens;
using Meros.Project;
using System.Text.Json.Serialization;
using Microsoft.Graph.Applications.GetAvailableExtensionProperties;
using System.Linq.Expressions;
using Signum.Utilities.Reflection;
using DocumentFormat.OpenXml.Vml.Office;
using Signum.Authorization.Rules;

namespace Meros.Tasks;

public static class TaskLogic
{
    static Func<TaskConfigEmbedded> getConfig = null!;
    public static TaskConfigEmbedded TaskConfig
    {
        get { return getConfig(); }
    }

    public static Action<TaskEntity, object?[]?> BillableChange = null!;
    
    public static Func<TaskEntity, bool> BudgetExceeds = null!;

    [AutoExpressionField]
    public static IQueryable<TaskEntity> Tasks(this ColumnEntity c) => As.Expression(() => Database.Query<TaskEntity>().Where(ca => ca.Column.Is(c)));

    [AutoExpressionField]
    public static IQueryable<TaskEntity> Tasks(this ProjectEntity e) => As.Expression(() => Database.Query<TaskEntity>().Where(a => a.Project.Is(e)));

    [AutoExpressionField]
    public static IQueryable<TaskTransitionEntity> TaskTransitions(this TaskEntity c) => As.Expression(() => Database.Query<TaskTransitionEntity>().Where(ct => ct.Task.Is(c)));

    [AutoExpressionField]
    public static IQueryable<TaskRelationshipEntity> Relationships(this TaskEntity e) => As.Expression(() => Database.Query<TaskRelationshipEntity>().DisableQueryFilter().Where(a => a.FromTask.Is(e)));


    [AutoExpressionField]
    public static IQueryable<TaskEntity> DescendantTasks(this TaskEntity t) => As.Expression(() => Database.Query<TaskEntity>().Where(des => des.Project.Is(t.Project) && (bool)des.Route.IsDescendantOf(t.Route)));
    
    [AutoExpressionField]
    public static IQueryable<TaskEntity> AncestorTasks(this TaskEntity t) => As.Expression(() => Database.Query<TaskEntity>().Where(anc => anc.Project.Is(t.Project) && (bool)t.Route.IsDescendantOf(anc.Route)));

    [AutoExpressionField]
    public static IQueryable<LabelEntity> InheritedLabelsWithoutType(this TaskEntity t) => As.Expression(() =>
       (from mle in Database.MListQuery((TaskEntity e) => e.Labels)
        where mle.Parent.Project.Is(t.Project) && (bool)t.Route.IsDescendantOf(mle.Parent.Route)
        where mle.Element.Type == null
        select mle.Element));

    [AutoExpressionField]
    public static IQueryable<LabelEntity> AncestorsBillableLabels(this TaskEntity t) => As.Expression(() =>
        t.AncestorTasks().SelectMany(t => t.Labels).Where(l => l.Type!.Kind == LabelKind.Billable));
    
    [AutoExpressionField]
    public static IQueryable<LabelEntity> InheritedLabelsWithType(this TaskEntity t) =>
     As.Expression(() => (from mle in Database.MListQuery((TaskEntity e) => e.Labels)
                          where mle.Parent.Project.Is(t.Project) && (bool)t.Route.IsDescendantOf(mle.Parent.Route)
                          where mle.Element.Type != null
                          group mle by mle.Element.Type into gr
                          select gr.OrderByDescending(mle => mle.Parent.Route.GetLevel()).First().Element));

    [AutoExpressionField]
    public static LabelEntity? LabelByType(this TaskEntity t, LabelTypeEntity lt) =>
    As.Expression(() => t.Labels.SingleOrDefaultEx(a => a.Type.Is(lt)));


    [AutoExpressionField]
    public static LabelEntity? InheritedLabelByType(this TaskEntity t, LabelTypeEntity lt) =>
        As.Expression(() => (from mle in Database.MListQuery((TaskEntity e) => e.Labels)
                             where mle.Parent.Project.Is(t.Project) && (bool)t.Route.IsDescendantOf(mle.Parent.Route)
                             where mle.Element.Type.Is(lt)
                             orderby mle.Parent.Route.GetLevel() descending
                             select mle.Element).FirstOrDefault());

    [AutoExpressionField]
    public static TaskInfo ToTaskInfo(this TaskEntity t) => As.Expression(() => new TaskInfo
    {
        Lite = t.ToLite(),
        Route = t.Route.ToString(),
        TaskCode = t.TaskCode,
        Title = t.Title,
        DueDate = t.DueDate,
        DueDateState = t.DueDateState,
        Attachments = t.Attachments().Count(),
        Extension = GetTaskInfoExtensions(t),
        HasDescription = t.Description.HasText(),
        Comments = t.Comments().Count(),
        SubTasks = t.ChildTasks().Select(a => new SubTaskInfo { Lite = a.ToLite(), State = a.State, InDoneColumn = a.Column != null && a.Column.ArchiveTasksOlderThan.HasValue  }).ToList(),
        Labels = t.Labels.Select(l => new LabelInfo { Lite = l.ToLite(), LabelType = (l.Type!).ToLite(), LabelTicks = l.Ticks, Color = l.Color }).ToList(),
        AssignedTo = t.AssignedTo,
        Priority = t.Priority,
        FirstImage = t.Attachments()
        .OrderBy(a => a.CreationDate)
        .Where(a => a.Type == AttachmentType.Image || a.Type == AttachmentType.InlineImage)
        .Select(a => a.File)
        .FirstOrDefault(),
        TaskTicks = t.Ticks,
        AssignedToTicks = t.AssignedTo == null ? 0 : t.AssignedTo.Entity.Ticks,
    });

    [MethodExpander(typeof(TypeInfoExtensionsExpander))]
    private static Dictionary<string, object?> GetTaskInfoExtensions(TaskEntity t)
    {  
        return RegisteredTaskInfoExtensions.ToDictionary(kvp => kvp.Key, kvp => kvp.Value.Evaluate(t));
    }

    public static Dictionary<string, Expression<Func<TaskEntity, object?>>> RegisteredTaskInfoExtensions = new Dictionary<string, Expression<Func<TaskEntity, object?>>>();

    class TypeInfoExtensionsExpander : IMethodExpander
    {
        static MethodInfo miAdd = ReflectionTools.GetMethodInfo(() => new Dictionary<string, object?>().Add("name", null));
        public Expression Expand(Expression? instance, Expression[] arguments, MethodInfo mi)
        {
            var newDic = Expression.New(typeof(Dictionary<string, object?>));

            var t = arguments[0];

            return Expression.ListInit(newDic,
                RegisteredTaskInfoExtensions
                .Select(kvp => Expression.ElementInit(miAdd, Expression.Constant(kvp.Key), Expression.Invoke(kvp.Value, t)))
                .ToList()
                );
        }
    }

    [AutoExpressionField]
    public static TaskTransitionInfo ToTaskTransitionInfo(this TaskTransitionEntity tt) => As.Expression(() => new TaskTransitionInfo
    {
        CreationDate = tt.CreationDate,
        Entity = tt.ToLite(),
        From = tt.From,
        To = tt.To,
        FromPosition = tt.FromPosition,
        ToPosition = tt.ToPosition,
        User = tt.User,
        type = tt.NotificationType,
    });

    [AutoExpressionField]
    public static IQueryable<TaskEntity> ChildTasks(this TaskEntity e) =>
    As.Expression(() => e.Relationships().Where(r => r.Type == TaskRelationshipType.Child).Select(r => r.ToTask.Entity));

    [AutoExpressionField]
    public static IQueryable<TaskEntity> ActiveChildTasks(this TaskEntity e) =>
    As.Expression(() => e.Relationships().Where(r => r.Type == TaskRelationshipType.Child).Select(r => r.ToTask.Entity).Where(t => t.State == TaskState.Active));

    [AutoExpressionField]
    public static TaskEntity? ParentTask(this TaskEntity e) =>
    As.Expression(() => e.Relationships().Where(r => r.Type == TaskRelationshipType.Parent).Select(r => r.ToTask.Entity).SingleOrDefaultEx());

    public static HashSet<Lite<UserEntity>> UsersToNotify(this TaskEntity task) => UsersToNotify(task.ToLite(), task.Project, new[] { task.Column?.ToLite() });
    public static HashSet<Lite<UserEntity>> UsersToNotify(this Lite<TaskEntity> task)
    {
        var pair = task.InDB(t => new { t.Project, Column = t.Column!.ToLite() });
        return task.UsersToNotify(pair.Project, new[] { pair.Column });
    }

    public static HashSet<Lite<UserEntity>> UsersToNotify(this Lite<TaskEntity> task, Lite<ProjectEntity> proj, Lite<ColumnEntity>?[] columns)
    {
        using (AuthLogic.Disable())
        {
            var result = proj.UsersToNotify().ToHashSet();

            var cols = columns.NotNull().ToList();

            if (cols.Any())
            {
                foreach (var item in Database.Query<NotificationConfigEntity>().Where(a => cols.Contains(a.Target)).Select(a => new { a.User, a.ReceiveNotifications }).ToList())
                {
                    if (item.ReceiveNotifications)
                        result.Add(item.User);
                    else
                        result.Remove(item.User);
                }
            }

            foreach (var item in Database.Query<NotificationConfigEntity>().Where(a => a.Target.Is(task)).Select(a => new { a.User, a.ReceiveNotifications }).ToList())
            {
                if (item.ReceiveNotifications)
                    result.Add(item.User);
                else
                    result.Remove(item.User);
            }

            if (UserEntity.Current != null)
                result.Remove(UserEntity.Current);

            return result;
        }
    }

    public static void EnsureNotificationConfig(this TaskEntity task, Lite<UserEntity>? user = null) => task.ToLite().EnsureNotificationConfig(task.State, task.Project, task.Column?.ToLite(), user);
    public static void EnsureNotificationConfig(this Lite<TaskEntity> task, Lite<UserEntity>? user = null)
    {
        var pair = task.InDB(t => new { t.State, t.Project, Column = t.Column!.ToLite() });
        task.EnsureNotificationConfig(pair.State, pair.Project, pair.Column, user);
    }

    public static void EnsureNotificationConfig(this Lite<TaskEntity> task, TaskState state, Lite<ProjectEntity> project, Lite<ColumnEntity>? column, Lite<UserEntity>? user = null)
    {
        if (state != TaskState.Active)
            return;

        using (AuthLogic.Disable())
        {
            user ??= UserEntity.Current;

            var rules = Database.Query<NotificationConfigEntity>()
                .Where(a => a.User.Is(user))
                .Where(a => a.Target.Is(task) || a.Target.Is(column) || a.Target.Is(project))
                .ToDictionaryEx(a => a.Target, a => a.ReceiveNotifications);

            if (rules.ContainsKey(task))
                return;

            var current = (column != null ? rules.TryGetS(column) : null) ?? rules.TryGetS(project);

            if (current == true)
                return;

            new NotificationConfigEntity
            {
                User = user,
                Target = task,
                ReceiveNotifications = true,
            }.Execute(NotificationConfigOperation.Save);
        }
    }


    public static void Start(SchemaBuilder sb, Func<TaskConfigEmbedded> getTaskConfig)
    {
        if (sb.NotDefined(MethodInfo.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(ProjectTaskMixin));
            MixinDeclarations.AssertDeclared(typeof(DomainRoleEntity), typeof(DomainRoleTaskMixin));

            getConfig = getTaskConfig;

            sb.Include<TaskEntity>()
              .WithUniqueIndex((TaskEntity e) => new { e.Column, e.Order }, e => e.Column != null && e.DisableOrderIndex != true)
              .WithUniqueIndex((TaskEntity e) => new { e.Project, e.Route })
              .WithUniqueIndex((TaskEntity e) => new { e.TaskNumber, e.Project}, includeFields: t => new { t.ProjectPrefix, t.Title })
              .WithUniqueIndex((TaskEntity e) => new { e.TaskNumber, e.ProjectPrefix})
              .WithUniqueIndexMList(a => a.Labels, mle => new { mle.Element, mle.Parent })
              .WithExpressionFrom((ProjectEntity p) => p.Tasks())
              .WithExpressionFrom((ColumnEntity c) => c.Tasks())
              .WithExpressionWithParameter(TaskMessage.Label, q => LabelLogic.LabelTypesCache.Value, (t, lt) => t.LabelByType(lt))
              .WithExpressionWithParameter(TaskMessage.InheritedLabel, q => LabelLogic.LabelTypesCache.Value, (t, lt) => t.InheritedLabelByType(lt))
              .WithQuery(() => c => new
              {
                  Entity = c,
                  c.TaskCode,
                  c.Title,
                  c.State,
                  c.DueDate,
                  c.Column,
                  c.Project,
              });

            PropertyAuthLogic.SetMaxAutomaticUpgrade(PropertyRoute.Construct((TaskEntity t) => t.OnlyAllowedUsers), PropertyAllowed.None);
            PropertyAuthLogic.SetMaxAutomaticUpgrade(PropertyRoute.Construct((TaskEntity t) => t.AllowedUsers), PropertyAllowed.None);

            ProjectLogic.OnSave += proj => {
                if (proj.IsNew)
                    return;
                if (proj.InDB(a => a.Mixin<ProjectTaskMixin>().Prefix) != proj.Mixin<ProjectTaskMixin>().Prefix)
                {
                    proj.Tasks()
                    .UnsafeUpdate()
                    .Set(e => e.ProjectPrefix, e => proj.Mixin<ProjectTaskMixin>().Prefix)
                    .Execute();
                }
            };

            QueryLogic.Expressions.Register((TaskEntity t) => t.AncestorsBillableLabels());
            QueryLogic.Expressions.Register((TaskEntity t) => t.InheritedLabelsWithType(), TaskMessage.InheritedLabelsWithType);
            QueryLogic.Expressions.Register((TaskEntity t) => t.InheritedLabelsWithoutType(), TaskMessage.InheritedLabelsWithoutType);

            QueryUtils.OrderAdapters.Add(qt =>
            {
                QueryToken? st;
                if (qt is EntityPropertyToken ept && ept.PropertyInfo.Name == nameof(TaskEntity.TaskCode))
                    st = qt.Parent!.SubTokenInternal(nameof(TaskEntity.TaskNumber), 0);
                else if (qt is ColumnToken ct && ct.QueryName.Equals(typeof(TaskEntity)) && ct.Column.Name == nameof(TaskEntity.TaskCode))
                {
                    var entity = QueryLogic.Queries.QueryDescription(typeof(TaskEntity)).Columns.Single(a => a.IsEntity);
                    st = new ColumnToken(entity, typeof(TaskEntity)).SubTokenInternal(nameof(TaskEntity.TaskNumber), 0);
                }
                else
                    st = null;

                if (st == null)
                    return null;

                return ctx => st.BuildExpression(ctx);
            });

            QueryLogic.Expressions.Register((SqlHierarchyId t) => t.ToString(), TaskMessage.ToStr.NiceToString, "ToString");
            QueryLogic.Expressions.Register((TaskEntity t) => t.ChildTasks(), TaskMessage.ChildTasks);
            QueryLogic.Expressions.Register((TaskEntity t) => t.ActiveChildTasks());
            QueryLogic.Expressions.Register((TaskEntity t) => t.ParentTask(), TaskMessage.ParentTask);
            QueryLogic.Expressions.Register((TaskEntity t) => t.AncestorTasks(), TaskMessage.AncestorTasks);
            QueryLogic.Expressions.Register((TaskEntity t) => t.DescendantTasks(), TaskMessage.DescendantTasks);




            AlertLogic.RegisterAlertType(TaskAlert.NewTaskCreatedForYou, TaskAlertMessage.TargetHasBeenCreatedForYou);
            AlertLogic.RegisterAlertType(TaskAlert.NewTaskAssignedToYou, TaskAlertMessage.YouHaveBeenAssignedToTarget);
            AlertLogic.RegisterAlertType(TaskAlert.NoLongerAssignedToTask, TaskAlertMessage.YouAreNoLongerAssignedToTarget);
            AlertLogic.RegisterAlertType(TaskAlert.YourTaskHasBeenModified, TaskAlertMessage.YourTaskTargetHasBeenModified);
            AlertLogic.RegisterAlertType(TaskAlert.YourTaskHasBeenDeleted, TaskAlertMessage.YourTaskTarget0HasBeenDeleted);
            AlertLogic.RegisterAlertType(TaskAlert.YourTaskHasBeenDeletedWithAlternative, TaskAlertMessage.YourTaskTarget0HasBeenDeletedWith1AsAlternative);
            AlertLogic.RegisterAlertType(TaskAlert.YourTaskHasBeenMoved, TaskAlertMessage.YourTaskTargetHasBeenMovedTo0);
            AlertLogic.RegisterAlertType(TaskAlert.YourTaskHasBeenDiscarded, TaskAlertMessage.YourTaskTargetHasBeenDiscarded);
            AlertLogic.RegisterAlertType(TaskAlert.YourTaskHasBeenReactivated, TaskAlertMessage.YourTaskTargetHasBeenReactivated);
            AlertLogic.RegisterAlertType(TaskAlert.YourTaskPriorityChanged, TaskAlertMessage.ThePriorityOfYourTaskTargetHasChangedFrom0To1);

            AlertLogic.RegisterAlertType(TaskAlert.NewTaskCreated, TaskAlertMessage.TargetHasBeenCreated);
            AlertLogic.RegisterAlertType(TaskAlert.TaskAssignedToChanged, TaskAlertMessage.TargetHasBeenAssignedTo0Was1);
            AlertLogic.RegisterAlertType(TaskAlert.TaskHasBeenModified, TaskAlertMessage.TargetHasBeenModified);
            AlertLogic.RegisterAlertType(TaskAlert.TaskHasBeenDeleted, TaskAlertMessage.Target0HasBeenDeleted);
            AlertLogic.RegisterAlertType(TaskAlert.TaskHasBeenDeletedWithAlternative, TaskAlertMessage.Target0HasBeenDeletedWith1AsAlternative);
            AlertLogic.RegisterAlertType(TaskAlert.TaskHasBeenMoved, TaskAlertMessage.TargetHasBeenMovedTo0);
            AlertLogic.RegisterAlertType(TaskAlert.TaskHasBeenDiscarded, TaskAlertMessage.TargetHasBeenDiscarded);
            AlertLogic.RegisterAlertType(TaskAlert.TaskHasBeenReactivated, TaskAlertMessage.TargetHasBeenReactivated);
            AlertLogic.RegisterAlertType(TaskAlert.TaskPriorityChanged, TaskAlertMessage.ThePriorityOfTargetHasChangedFrom0To1);           
            AlertLogic.RegisterAlertType(TaskAlert.TaskBudgetWarning, TaskAlertMessage.Consumed0HoursOf1HoursThatAssignedToTarget);
            AlertLogic.RegisterAlertType(TaskAlert.TaskBudgetExceedsLimit, TaskAlertMessage._0CanNotCreateNewWorkLogForTargetBecauseExceedsTaskBudgetLimit);

            sb.Include<TaskTransitionEntity>()
              .WithIndex(a => new { a.User, a.Task }, null, a => new { a.CreationDate })
              .WithExpressionFrom((TaskEntity t)=> t.TaskTransitions())
              .WithQuery(() => c => new
              {
                  Entity = c,
                  c.Id,
                  c.CreationDate,
                  c.Task,
                  c.User,
                  c.From,
                  c.FromPosition,
                  c.To,
                  c.ToPosition,
              });

            sb.Include<TaskAssignedLogEntity>()
                .WithUniqueIndex(a=>a.Task, a => a.EndDate == null)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.StartDate,
                  e.EndDate,
                  e.Duration,
                  e.AssignedTo,
                  e.Task,
              });

            sb.Include<TaskRelationshipEntity>()
                .WithExpressionFrom((TaskEntity t) => t.Relationships())
                .WithUniqueIndex(a => new { a.FromTask, a.ToTask })
                .WithUniqueIndex(a => new { a.FromTask }, a => a.Type == TaskRelationshipType.Parent)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.FromTask,
                    e.Type,
                    e.ToTask,
                });

            sb.Schema.EntityEvents<TaskEntity>().PreUnsafeDelete += query =>
            {
                if (query.SelectMany(t => t.ChildTasks()).Any())
                    throw new InvalidOperationException("Some tasks have children");

                query.SelectMany(a => Database.Query<TaskRelationshipEntity>().Where(r => r.FromTask.Is(a))).UnsafeDelete();
                query.SelectMany(a => Database.Query<TaskRelationshipEntity>().Where(r => r.ToTask.Is(a))).UnsafeDelete();
                query.SelectMany(a => a.TaskTransitions()).UnsafeDelete();
                return null;
            };

            ProcessLogic.Register(DevelopmentProcess.ArchiveTasks, new PackageExecuteAlgorithm<TaskEntity>(TaskOperation.ArchiveDone));
            SimpleTaskLogic.Register(DevelopmentTask.ArchiveTasks, stc =>
            {
                var toUpdate = (from t in Database.Query<TaskEntity>()
                                where t.Column != null && t.Column.ArchiveTasksOlderThan != null
                                let tt = t.TaskTransitions().Where(a => a.To.Is(t.Column)).OrderByDescending(a => a.CreationDate).FirstOrDefault()
                                where tt.CreationDate.AddDays(t.Column!.ArchiveTasksOlderThan!.Value) < Clock.Now
                                select t);

                if (toUpdate.IsEmpty())
                    return null;

                return ProcessLogic.Create(DevelopmentProcess.ArchiveTasks, new PackageEntity().CreateLinesQuery(toUpdate)).Execute(ProcessOperation.Execute).ToLite();
            });

            TaskRelationshipGraph.Register();
            TaskGraph.Register();

            if (sb.WebServerBuilder != null)
                ProjectServer.Start(sb.WebServerBuilder);
        }
    }

    public static void RegisterTypeConditions()
    {
        RegisterDomainWithFullSync<BoardEntity>(b => b.Project, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks);
        RegisterDomainWithFullSync<ColumnEntity>(c => c.Project, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks, compile: true);
        RegisterDomainWithFullSync<LabelEntity>(l => l.Project, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks, compile: true);
        RegisterDomainWithFullSync<TaskEntity>(t => t.Project, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks);
        TypeConditionLogic.Register(DomainCondition.Domain_Read, (TaskRelationshipEntity tr) => tr.FromTask.Entity.InCondition(DomainCondition.Domain_Read) && tr.ToTask.Entity.InCondition(DomainCondition.Domain_Read));
        TypeConditionLogic.Register(DomainCondition.Domain_Write, (TaskRelationshipEntity tr) => tr.FromTask.Entity.InCondition(DomainCondition.Domain_Write) && tr.ToTask.Entity.InCondition(DomainCondition.Domain_Write));
        TypeConditionLogic.Register(DomainCondition.Domain_Admin, (TaskRelationshipEntity tr) => tr.FromTask.Entity.InCondition(DomainCondition.Domain_Admin) && tr.ToTask.Entity.InCondition(DomainCondition.Domain_Admin));
        TypeConditionLogic.Register(SyncCondition.FullSynchronization, (TaskRelationshipEntity tr) => tr.FromTask.Entity.InCondition(SyncCondition.FullSynchronization) || tr.ToTask.Entity.InCondition(SyncCondition.FullSynchronization));
        RegisterDomainWithFullSync<TaskTransitionEntity>(tt => tt.Task.Entity.Project, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks);
        RegisterDomainWithFullSync<CommentEntity>(c => c.Task.Entity.Project, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks);
        RegisterDomainWithFullSync<AttachmentEntity>(a => a.Task.Entity.Project, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks);
        RegisterDomainWithFullSync<SynchronizationEntity>(a => a.Project, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks);
        RegisterDomainWithFullSync<TaskAssignedLogEntity>(a => a.Task.Entity.Project, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks);
    }

    public static void RegisterDomainWithFullSync<T>(Expression<Func<T, Lite<IDomainEntity>>> getDomain, Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel, bool compile = false, PropertyRoute? overridePr = null,
        Func<T, Lite<IDomainEntity>>? getDomainFunc = null)
        where T : Entity
    {
        DomainRoleLogic.RegisterDomainCondition<T>(DomainCondition.Domain_Read, getDomain, getAccessLevel, compile, getDomainFunc, AccessLevel.Read);
        DomainRoleLogic.RegisterDomainCondition<T>(DomainCondition.Domain_Write, getDomain, getAccessLevel, compile, getDomainFunc, AccessLevel.Write);
        DomainRoleLogic.RegisterDomainCondition<T>(DomainCondition.Domain_Admin, getDomain, getAccessLevel, compile, getDomainFunc, AccessLevel.Admin);

        var pr = overridePr ?? PropertyRoute.Construct(getDomain);
        DomainRoleLogic.RegisterDomainQueryContext<T>(pr, getAccessLevel);

        RegisterFullSync(getDomain, compile);
    }

    static void RegisterFullSync<T>(Expression<Func<T, Lite<IDomainEntity>>> getDomain, bool registerCompile) where T : Entity
    {
        if (registerCompile)
            TypeConditionLogic.Register(SyncCondition.FullSynchronization,
                (T entity) => ((ProjectEntity)getDomain.Evaluate(entity).Entity).Mixin<ProjectTaskMixin>().SyncIntegration != null,
                (T entity) => (getDomain.Evaluate(entity) as Lite<ProjectEntity>)?.RetrieveFromCache().Mixin<ProjectTaskMixin>().SyncIntegration != null
                );
        else
            TypeConditionLogic.Register(SyncCondition.FullSynchronization,
                (T entity) => ((ProjectEntity)getDomain.Evaluate(entity).Entity).Mixin<ProjectTaskMixin>().SyncIntegration != null);
    }

    public static TaskEntity SetTaskNumberAndRoute(this TaskEntity t)
    {
        using (ExecutionMode.Global())
        {
            var nextNumber = (Database.Query<TaskEntity>().Max(a => (int?)a.TaskNumber) ?? 0) + 1;
            t.TaskNumber = Math.Max(nextNumber, TaskLogic.TaskConfig.MinTaskNumber);
        }

        var parentRoute = t.FromTaskRelationship == TaskRelationshipType.Child ? t.FromTask!.InDB(a => a.Route) : SqlHierarchyId.GetRoot();
        var lastChild = TaskLogic.LastChild(parentRoute, t.Project);
        t.Route = parentRoute.GetDescendant(lastChild, SqlHierarchyId.Null);

        return t;
    }

    public static SqlHierarchyId LastChild(SqlHierarchyId node, Lite<ProjectEntity> project)
    {
        using (ExecutionMode.Global())
        {           
            var r = Database.Query<TaskEntity>()
                 .Where(t => t.Project.Is(project) && (bool)(t.Route.GetAncestor(1) == node))
                .Select(c => c.Route).ToList();
            
            return r.Count > 0 ? r.OrderByDescending(n => n).First() : SqlHierarchyId.Null;
        }
    }
}


public class TaskRelationshipGraph : Graph<TaskRelationshipEntity>
{
    public static void Register()
    {
        new Execute(TaskRelationshipOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) =>
            {
                if (!e.IsNew)
                    Database.Query<TaskRelationshipEntity>().Where(other => other.FromTask.Is(e.ToTask) && other.ToTask.Is(e.FromTask)).UnsafeDelete();


                var fromProj = e.FromTask.InDB(a => a.Project);
                var toProj = e.ToTask.InDB(a => a.Project);
                if (!fromProj.Is(toProj) && e.Type is TaskRelationshipType.Child or TaskRelationshipType.Parent)
                    throw new InvalidOperationException($"Impossible to create {e.Type} relationship because From Tasks belong to project {fromProj}, while To Task belongs to {toProj}");

                e.Save();

                new TaskRelationshipEntity
                {
                    FromTask = e.ToTask,
                    ToTask = e.FromTask,
                    Type = Oposite(e.Type)
                }.Save();

                FixRoutes(e.ToTask);
                FixRoutes(e.FromTask);
            },
        }.Register();

        new Execute(TaskRelationshipOperation.Delete)
        {
            Execute = (e, _) =>
            {
                Database.Query<TaskRelationshipEntity>().Where(other => other.FromTask.Is(e.ToTask) && other.ToTask.Is(e.FromTask)).UnsafeDelete();
                e.Delete();

                FixRoutes(e.ToTask);
                FixRoutes(e.FromTask);
            },
        }.Register();
    }

    public static void FixRoutes(Lite<TaskEntity> task)
    {
        var parentRoute = Database.Query<TaskRelationshipEntity>()
            .Where(a => a.FromTask.Is(task) && a.Type == TaskRelationshipType.Parent)
            .Select(a => (SqlHierarchyId?)a.ToTask.Entity.Route).ToArray().SingleOrDefaultEx() ??
            SqlHierarchyId.GetRoot();

        var currentRoute = task.InDB(a => a.Route);

        if (currentRoute.GetAncestor(1) == parentRoute)
            return;

        var project = task.InDB(a => a.Project);

        var lastChild = TaskLogic.LastChild(parentRoute, project);

        var newRoute = parentRoute.GetDescendant(lastChild, SqlHierarchyId.Null);

        var result = Database.Query<TaskEntity>()
            .Where(a => a.Project.Is(project) && (bool)a.Route.IsDescendantOf(currentRoute))
            .UnsafeUpdate()
            .Set(a => a.Route, a => a.Route.GetReparentedValue(currentRoute, newRoute))
            .Execute();

        if (result == 0)
            throw new InvalidOperationException("Unexpected FixRoutes with no changes");
    }

    public static TaskRelationshipType Oposite(TaskRelationshipType relationship) => relationship switch
    {
        TaskRelationshipType.Parent => TaskRelationshipType.Child,
        TaskRelationshipType.Child => TaskRelationshipType.Parent,
        TaskRelationshipType.Next => TaskRelationshipType.Previous,
        TaskRelationshipType.Previous => TaskRelationshipType.Next,
        _ => throw new UnexpectedValueException(relationship),
    };

    public static bool IsParentOrChild(TaskRelationshipType relationship) => relationship switch
    {
        TaskRelationshipType.Parent => true,
        TaskRelationshipType.Child => true,
        _ => false,
    };
}

public class TaskGraph : Graph<TaskEntity, TaskState>
{
    public static void Register()
    {
        GetState = a => a.State;

        new ConstructFrom<ColumnEntity>(TaskOperation.CreateTaskFromColumn)
        {
            ToStates = { TaskState.Active },
            Construct = (c, args) => new TaskEntity
            {
                Column = c,
                Project = c.Project,
                Title = args.TryGetArgC<string>()!,
            }.ExecuteDynamicScripts(TaskOperation.CreateTaskFromColumn.Symbol)
        }.Register();

        new ConstructFrom<TaskEntity>(TaskOperation.CreateTaskFromTask)
        {
            CanBeModified = true,
            ToStates = { TaskState.Active },
            Construct = (task, args) => new TaskEntity
            {
                Project = task.Project,
                Column = args.TryGetArgC<Lite<ColumnEntity>>()?.Retrieve() ?? task.Column,
                FromTask = task.ToLite(),
                FromTaskRelationship = args.GetArg<TaskRelationshipType>(),
            }.ExecuteDynamicScripts(TaskOperation.CreateTaskFromColumn.Symbol)
        }.Register();

        new Execute(TaskOperation.Save)
        {
            CanBeModified = true,
            CanBeNew = true,
            FromStates = { TaskState.Active },
            ToStates = { TaskState.Active },
            Execute = (t, args) =>
            {
                if (t.IsNew)
                {
                    t.ProjectPrefix = t.Project.InDB(a => a.Mixin<ProjectTaskMixin>().Prefix);
                    t.CreatedBy = UserEntity.Current;
                    if (t.Column != null)
                        t.Order = (t.Column.InDB().SelectMany(a => a.Tasks()).Max(a => (decimal?)a.Order) ?? -1) + 1;

                    t.SetTaskNumberAndRoute();

                    InlineImagesLogic.SynchronizeInlineImages(t);

                    if (t.Column != null && t.AssignedTo == null)
                    {
                        if (t.Column.AutomaticallyAssignTo != null)
                            t.AssignedTo = t.Column.AutomaticallyAssignTo;
                        else if (t.Column.AssignedToMandatory)
                            t.AssignedTo = UserEntity.Current;
                    }

                    t.Save();

                    t.EnsureNotificationConfig();
                    if (t.AssignedTo != null && !t.AssignedTo.Is(UserEntity.Current))
                    {
                        t.EnsureNotificationConfig(t.AssignedTo);
                        t.CreateAlert(TaskAlert.NewTaskCreatedForYou, recipient: t.AssignedTo, groupTarget: t.Project);
                    }

                    foreach (var user in t.UsersToNotify().Except(new[] { t.AssignedTo }))
                    {
                        t.CreateAlert(TaskAlert.NewTaskCreated, recipient: user, groupTarget: t.Project);
                    }

                    if (t.FromTaskRelationship != null)
                    {
                        var pro = t.FromTask!.InDB(a => a.Project);
                        if (!pro.Is(t.Project))
                            throw new InvalidOperationException($"FromTask belong to Project {pro}");

                        using (OperationLogic.AllowSave<TaskRelationshipEntity>())
                        {
                            new TaskRelationshipEntity { FromTask = t.FromTask!, ToTask = t.ToLite(), Type = t.FromTaskRelationship.Value }.Save();
                            new TaskRelationshipEntity { FromTask = t.ToLite(), ToTask = t.FromTask!, Type = TaskRelationshipGraph.Oposite(t.FromTaskRelationship.Value) }.Save();
                        }

                        t.FromTaskRelationship = null;
                        t.FromTask = null;
                        GraphExplorer.CleanModifications(new[] { t });
                    }

                    var pos = Position(t);
                    new TaskTransitionEntity
                    {
                        Task = t.ToLite(),
                        User = UserEntity.Current,
                        From = null,
                        FromPosition = null,
                        To = t.Column?.ToLite(),
                        ToPosition = pos,
                        NotificationType = NotificationType.Created,
                    }.Save();

                    UpdateTaskAssignedLog(t);
                }
                else if (InlineImagesLogic.SynchronizeInlineImages(t) || GraphExplorer.IsGraphModified(t))
                {
                    if (t.Budget?.LimitWorkLogsToBudget == true)
                    {
                        if(TaskLogic.BudgetExceeds?.Invoke(t) == true)
                        {
                            throw new InvalidOperationException(TaskMessage.AssignedWorkLogsDuraitonIsMoreThanBudget.NiceToString());
                        }
                    }

                    t.EnsureNotificationConfig();
                    var oldAssigned = t.InDB(a => a.AssignedTo);

                    if (oldAssigned.Is(t.AssignedTo))
                    {
                        if (oldAssigned != null && !oldAssigned.Is(UserEntity.Current))
                        {
                            t.DeleteUnattendedAlerts(TaskAlert.YourTaskHasBeenModified, recipient: t.AssignedTo);
                            t.CreateAlert(TaskAlert.YourTaskHasBeenModified, recipient: t.AssignedTo, groupTarget: t.Project);
                        }

                        foreach (var user in t.UsersToNotify().Except(new[] { t.AssignedTo }))
                        {
                            t.CreateAlert(TaskAlert.TaskHasBeenModified, recipient: user, groupTarget: t.Project);
                        }
                    }
                    else
                    {
                        t.EnsureNotificationConfig(t.AssignedTo);
                        ChangeAssignedToAlerts(t, oldAssigned);
                    }

                    TaskLogic.BillableChange?.Invoke(t, args);

                    UpdateTaskAssignedLog(t);
                    var pos = Position(t);
                    new TaskTransitionEntity
                    {
                        Task = t.ToLite(),
                        User = UserEntity.Current,
                        From = t.Column!.ToLite(),
                        FromPosition = pos,
                        To = t.Column!.ToLite(),
                        ToPosition = pos,
                        NotificationType = NotificationType.Modified,
                    }.Save();
                }

                if (t.Budget != null && t.Budget.Creator == null)
                    t.Budget.Creator = UserEntity.Current;

                t.ExecuteDynamicScripts(TaskOperation.Save.Symbol);
            }
        }.Register();


        new Execute(TaskOperation.ArchiveDiscard)
        {
            FromStates = { TaskState.Active },
            ToStates = { TaskState.ArchivedDiscarded },
            CanExecute = e => e.Column!= null && e.Column.ArchiveTasksOlderThan == null ? null : TaskMessage.Column0ArchivesTasksAsDone.NiceToString(e.Column), 
            Execute = (t, _) =>
            {
                var oldColumn = t.Column;
                var oldPosition = Position(t);

                if(t.AssignedTo != null && !t.AssignedTo.Is(UserEntity.Current))
                {
                    t.CreateAlert(TaskAlert.YourTaskHasBeenDiscarded, recipient: t.AssignedTo, groupTarget: t.Project);
                }

                foreach (var user in t.UsersToNotify().Except(new[] { t.AssignedTo }))
                {
                    t.CreateAlert(TaskAlert.TaskHasBeenDiscarded, recipient: user, groupTarget: t.Project);
                }

                t.Column = null;
                t.Order = null;
                t.ArchivedOn = Clock.Now;
                t.State = TaskState.ArchivedDiscarded;

                new TaskTransitionEntity
                {
                    Task = t.ToLite(),
                    User = UserEntity.Current,
                    From = oldColumn!.ToLite(),
                    FromPosition = oldPosition,
                    To = oldColumn!.ToLite(),
                    ToPosition = oldPosition,
                    NotificationType = NotificationType.Discarded,
                }.Save();

                UpdateTaskAssignedLog(t);
                NotificationConfigLogic.DeleteAllConfigs(t.ToLite());

                t.ExecuteDynamicScripts(TaskOperation.ArchiveDiscard.Symbol);
            }
        }.Register();

        new Execute(TaskOperation.ArchiveDone)
        {
            FromStates = { TaskState.Active },
            ToStates = { TaskState.ArchivedDone },
            CanExecute = e => e.Column != null && e.Column.ArchiveTasksOlderThan != null ? null : TaskMessage.Column0ArchivesTasksAsDiscarded.NiceToString(e.Column),
            Execute = (t, _) =>
            {
                var oldList = t.Column;
                var oldPosition = Position(t);

                t.Column = null;
                t.Order = null;
                t.ArchivedOn = Clock.Now;
                t.State = TaskState.ArchivedDone;

                new TaskTransitionEntity
                {
                    Task = t.ToLite(),
                    User = UserEntity.Current,
                    From = oldList!.ToLite(),
                    FromPosition = oldPosition,
                    To = null,
                    ToPosition = null,
                    NotificationType = NotificationType.Done,
                }.Save();

                UpdateTaskAssignedLog(t);
                NotificationConfigLogic.DeleteAllConfigs(t.ToLite());

                t.ExecuteDynamicScripts(TaskOperation.ArchiveDone.Symbol);
            }
        }.Register();

        new Execute(TaskOperation.Reactivate)
        {
            FromStates = { TaskState.ArchivedDiscarded, TaskState.ArchivedDone },
            ToStates = { TaskState.Active },
            Execute = (t, args) =>
            {
                t.State = TaskState.Active;
                t.ArchivedOn = null;
                t.Column = args.GetArg<Lite<ColumnEntity>>().RetrieveAndRemember();
                t.Order = (t.Column.InDB().SelectMany(a => a.Tasks()).Max(a => (decimal?)a.Order) ?? -1) + 1;

                if (t.AssignedTo != null && !t.AssignedTo.Is(UserEntity.Current))
                {
                    t.CreateAlert(TaskAlert.YourTaskHasBeenReactivated, recipient: t.AssignedTo, groupTarget: t.Project);
                }

                foreach (var user in t.UsersToNotify().Except(new[] { t.AssignedTo }))
                {
                    t.CreateAlert(TaskAlert.TaskHasBeenReactivated, recipient: user, groupTarget: t.Project);
                }

                var pos = Position(t);
                new TaskTransitionEntity
                {
                    Task = t.ToLite(),
                    User = UserEntity.Current,
                    From = null,
                    FromPosition = pos,
                    To = t.Column!.ToLite(),
                    ToPosition = pos,
                    NotificationType = NotificationType.Unarchived,
                }.Save();
                UpdateTaskAssignedLog(t);

                t.ExecuteDynamicScripts(TaskOperation.Reactivate.Symbol);
            }
        }.Register();

        new Delete(TaskOperation.Delete)
        {
            FromStates = { TaskState.ArchivedDone, TaskState.ArchivedDiscarded, TaskState.Active },
            Delete = (t, _) =>
            {
                t.ExecuteDynamicScripts(TaskOperation.Delete.Symbol);

                if (t.AssignedTo != null && !t.AssignedTo.Is(UserEntity.Current))
                {
                    t.CreateAlert(TaskAlert.YourTaskHasBeenDeleted, textArguments: new[] { t.ToString() }, recipient: t.AssignedTo, groupTarget: t.Project);
                }

                foreach (var user in t.UsersToNotify().Except(new[] { t.AssignedTo }))
                {
                    t.CreateAlert(TaskAlert.TaskHasBeenDeleted, textArguments: new[] { t.ToString() }, recipient: user, groupTarget: t.Project);
                }

                NotificationConfigLogic.DeleteAllConfigs(t.ToLite());
                Database.Query<TaskAssignedLogEntity>().Where(a => a.Task.Is(t)).UnsafeDelete();
                t.Delete();
            }
        }.Register();

        new Delete(TaskOperation.DeleteWithAlternative)
        {
            FromStates = { TaskState.ArchivedDone, TaskState.ArchivedDiscarded, TaskState.Active },
            Delete = (t, args) =>
            {
                var alternative = args.GetArg<Lite<TaskEntity>>();

                t.ExecuteDynamicScripts(TaskOperation.DeleteWithAlternative.Symbol, alternative);

                if (t.AssignedTo != null && !t.AssignedTo.Is(UserEntity.Current))
                {
                    t.CreateAlert(TaskAlert.YourTaskHasBeenDeletedWithAlternative, textArguments: new[] { t.ToString(), alternative.ToString() }, recipient: t.AssignedTo, groupTarget: t.Project);
                }

                foreach (var user in t.UsersToNotify().Except(new[] { t.AssignedTo }))
                {
                    t.CreateAlert(TaskAlert.TaskHasBeenDeletedWithAlternative, textArguments: new[] { t.ToString(), alternative.ToString() }, recipient: user, groupTarget: t.Project);
                }

                t.TaskTransitions().UnsafeDelete();
                NotificationConfigLogic.DeleteAllConfigs(t.ToLite());
                Database.Query<TaskRelationshipEntity>().Where(r => r.FromTask.Is(t)).UnsafeDelete();
                Database.Query<TaskRelationshipEntity>().Where(r => r.ToTask.Is(t)).UnsafeDelete();
                Database.Query<TaskAssignedLogEntity>().Where(a => a.Task.Is(t)).UnsafeDelete();

                Administrator.MoveAllForeignKeys(t.ToLite(), alternative);

                t.Delete();
            }
        }.Register();

        Schema.Current.EntityEvents<TaskEntity>().PreUnsafeDelete += query => { query.SelectMany(q => q.TaskTransitions()).UnsafeDelete(); return null; };

        new Execute(TaskOperation.Move)
        {
            FromStates = { TaskState.Active },
            ToStates = { TaskState.Active },
            Execute = (t, args) =>
            {
                var oldColumn = t.Column;
                var oldPosition = Position(t);

                var ops = args.GetArg<TaskMoveOptionsModel>();

                t.Column = ops.Column.Retrieve();
                if(t.Column.AutomaticallyAssignTo != null && !t.AssignedTo.Is(t.Column.AutomaticallyAssignTo))
                {
                    var oldAssigned = t.AssignedTo;
                    t.AssignedTo = t.Column.AutomaticallyAssignTo;
                    t.EnsureNotificationConfig(t.AssignedTo);
                    ChangeAssignedToAlerts(t, oldAssigned);
                }

                if(ops.SetAsLastTask)
                    t.Order = (t.Column.InDB().SelectMany(a => a.Tasks()).Max(a => (decimal?)a.Order) ?? -1) + 1;
                else
                    SetOrder(t, ops);

                var trans = new TaskTransitionEntity
                {
                    Task = t.ToLite(),
                    User = UserEntity.Current,
                    From = oldColumn!.ToLite(),
                    FromPosition = oldPosition,
                    To = t.Column!.ToLite(),
                    ToPosition = Position(t),
                    NotificationType = NotificationType.Moved,
                }.Save();

                UpdateTaskAssignedLog(t);

                if (t.AssignedTo != null && !t.AssignedTo.Is(UserEntity.Current))
                {
                    t.CreateAlert(TaskAlert.YourTaskHasBeenMoved, textArguments: new[] { t.Column.ToString() }, recipient: t.AssignedTo, groupTarget: t.Project);
                }

                foreach (var user in t.ToLite().UsersToNotify(t.Project, new[] { oldColumn?.ToLite(), t.Column.ToLite() }).Except(new[] { t.AssignedTo }))
                {
                    t.CreateAlert(TaskAlert.TaskHasBeenMoved, textArguments: new[] { t.Column.ToString() }, recipient: user, groupTarget: t.Project);
                }

                t.ExecuteDynamicScripts(TaskOperation.Move.Symbol, oldColumn);
            }
        }.Register();

        new Graph<TaskEntity>.Execute(TaskOperation.ChangePriority)
        {
            Execute = (t, args) =>
            {
                var oldPrio = t.Priority;
                var newPrio = args.TryGetArgS<TaskPriority>();

                if (oldPrio == newPrio)
                    return;

                t.Priority = newPrio;
                t.Save();

                ChangePrioAlerts(t, oldPrio);

                var pos = Position(t);
                new TaskTransitionEntity
                {
                    Task = t.ToLite(),
                    User = UserEntity.Current,
                    From = t.Column!.ToLite(),
                    FromPosition = pos,
                    To = t.Column!.ToLite(),
                    ToPosition = pos,
                    NotificationType = NotificationType.Modified,
                }.Save();

                t.ExecuteDynamicScripts(TaskOperation.ChangePriority.Symbol, oldPrio);
            }
        }.Register();

        new Graph<TaskEntity>.Execute(TaskOperation.ChangeAssignedTo)
        {
            Execute = (t, args) =>
            {
                var oldAssigned = t.AssignedTo;
                var newAssigned = args.TryGetArgC<Lite<UserEntity>>();

                if (oldAssigned.Is(newAssigned))
                    return;

                t.AssignedTo = newAssigned;
                t.Save();

                ChangeAssignedToAlerts(t, oldAssigned);

                var pos = Position(t);
                new TaskTransitionEntity
                {
                    Task = t.ToLite(),
                    User = UserEntity.Current,
                    From = t.Column!.ToLite(),
                    FromPosition = pos,
                    To = t.Column!.ToLite(),
                    ToPosition = pos,
                    NotificationType = NotificationType.Modified,
                }.Save();

                UpdateTaskAssignedLog(t);

                t.ExecuteDynamicScripts(TaskOperation.ChangePriority.Symbol, oldAssigned);
            }
        }.Register();

        new Graph<TaskEntity>.Execute(TaskOperation.MigrateToExistingProject)
        {
            Execute = (t, args) =>
            {
                throw new NotImplementedException();
            }
        }.Register();
    }

    private static void UpdateTaskAssignedLog(TaskEntity t)
    {
        using (AuthLogic.Disable())
        {
            if (t.Project.InDB(a => a.Mixin<ProjectTaskMixin>().TrackTaskAssignedLogs))
            {
                var active = Database.Query<TaskAssignedLogEntity>()
                    .Where(a => a.Task.Is(t.ToLite()) && a.EndDate == null)
                    .SingleOrDefault();

                var isDone = t.Column == null || t.Column.ArchiveTasksOlderThan != null;


                if (active != null && (isDone || !t.AssignedTo.Is(active.AssignedTo)))
                {
                    active.EndDate = Clock.Now;
                    active.Save();
                }

                if (!isDone && t.AssignedTo != null && !t.AssignedTo.Is(active?.AssignedTo))
                {
                    new TaskAssignedLogEntity
                    {
                        Task = t.ToLite(),
                        StartDate = Clock.Now,
                        AssignedTo = t.AssignedTo,
                    }.Save();
                }
            }
        }
    }

    private static void ChangeAssignedToAlerts(TaskEntity t, Lite<UserEntity>? oldAssigned)
    {
        if (oldAssigned != null && !oldAssigned.Is(UserEntity.Current))
            t.CreateAlert(TaskAlert.NoLongerAssignedToTask, recipient: oldAssigned, groupTarget: t.Project);

        if (t.AssignedTo != null && !t.AssignedTo.Is(UserEntity.Current))
            t.CreateAlert(TaskAlert.NewTaskAssignedToYou, recipient: t.AssignedTo, groupTarget: t.Project);

        foreach (var user in t.UsersToNotify().Except(new[] { t.AssignedTo, oldAssigned }))
            t.CreateAlert(TaskAlert.TaskAssignedToChanged, textArguments: new []{ t.AssignedTo?.ToString() ?? " - ", oldAssigned?.ToString() ?? " - " }, recipient: user, groupTarget: t.Project);
    }



    private static void ChangePrioAlerts(TaskEntity t, TaskPriority? oldPriority)
    {
        if(t.AssignedTo != null && !t.AssignedTo.Is(UserEntity.Current))
        {
            t.CreateAlert(TaskAlert.YourTaskPriorityChanged, textArguments: new[] { oldPriority?.ToString() ?? " - ", t.Priority?.ToString() ?? " - " }, recipient: t.AssignedTo, groupTarget: t.Project);
        }

        foreach (var user in t.UsersToNotify().Except(new[] { t.AssignedTo }))
            t.CreateAlert(TaskAlert.TaskPriorityChanged, textArguments: new[] { oldPriority?.ToString() ?? " - ", t.Priority?.ToString() ?? " - " }, recipient: t.AssignedTo, groupTarget: t.Project);
    }

    private static int? Position(TaskEntity c)
    {
        return c.Column?.InDB(l => l.Tasks().Count(a => a.Order < c.Order));
    }

    private static void SetOrder(TaskEntity c, TaskMoveOptionsModel ops)
    {
        if (ops.Previous == null && ops.Next == null)
            c.Order = 0;
        else if (ops.Previous == null)
            c.Order = ops.Next!.InDB(a => a.Order) - 1;
        else if (ops.Next == null)
            c.Order = ops.Previous!.InDB(a => a.Order) + 1;
        else
        {
            c.Order = ops.Next.InDB(a => a.Order);

            //https://stackoverflow.com/a/62390747/38670

            Database.Query<TaskEntity>()
                .Where(a => a.Column.Is(ops.Column))
                .Where(a => a.Order >= c.Order)
                .UnsafeUpdate()
                .Set(a => a.DisableOrderIndex, a => true)
                .Set(a => a.Order, a => a.Order + 1)
                .Execute();

            Database.Query<TaskEntity>()
                .Where(a => a.Column.Is(ops.Column))
                .UnsafeUpdate(a => a.DisableOrderIndex, a => false);
        }
    }
 
}

 

#pragma warning disable CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.
public class TaskInfo
{
    public Lite<TaskEntity> Lite;
    public string Route;
    public string TaskCode;
    public string Title;
    public DateTime? DueDate;
    public DueDateState? DueDateState; 
    public bool HasDescription;
    public int Comments;
    public int Attachments;
    public List<SubTaskInfo> SubTasks;
    
    public FilePathEmbedded? FirstImage;
    public List<LabelInfo> Labels;
    public Lite<UserEntity>? AssignedTo;
    public TaskPriority? Priority;

    public long TaskTicks;
    public long AssignedToTicks;

    [JsonExtensionData]
    public Dictionary<string, object?> Extension { get; set; } = new Dictionary<string, object?>();
}

public class SubTaskInfo
{
    public Lite<TaskEntity> Lite;
    public bool InDoneColumn;
    public TaskState State;
}


public class LabelInfo
{
    public Lite<LabelEntity> Lite;
    public Lite<LabelTypeEntity>? LabelType;
    public long LabelTicks;
    public string? Color;
}
#pragma warning restore CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.
