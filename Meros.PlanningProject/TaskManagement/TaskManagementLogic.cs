using Meros.PlanningProject.PSC;
using Meros.PlanningProject.WorkPackage;
using Meros.Project;
using Meros.Protocol;
using Meros.Tasks;
using Signum.API;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Utilities.Reflection;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PlanningProject.TaskManagement;
public static class TaskManagementLogic
{
    [AutoExpressionField]
    public static TaskEntity? ChainTask(this ProtocolPointEntity e) =>
        As.Expression(() => Database.Query<ProtocolPointEntity>().Where(pp => pp.ChainId.Equals(e.ChainId) && pp.Task() != null)
        .Select(pp => pp.Task()).SingleOrDefault());

    static GenericInvoker<Action<SchemaBuilder>> giRegisterPreUnsafeDelete = 
        new((sb) => RegisterPreUnsafeDelete<ProtocolPointEntity>(sb));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(ProtocolPointTypeEntity), typeof(ProtocolPointTypeTaskMixin));

        ReflectionServer.RegisterLike(typeof(TaskManagementOperation),
            () => TypeAuthLogic.GetAllowed(typeof(ProtocolPointEntity)).MaxUI() >= TypeAllowedBasic.Read);

        Schema.Current.EntityEvents<ProtocolPointEntity>().Saved += (e, args) =>
        {
            var task = e.ChainTask();
            if (e.Type.Mixin<ProtocolPointTypeTaskMixin>().CreateTask)
            {
                var state = e.DoneOn.HasValue ? TaskState.Done : ProtocolPointStateToTaskState(e.State);
                var (title, assignedTo, description, dueDate) = GetProtocolPointTaskData(e);
                
                if (task == null)
                {
                    CreateTaskFromProtocolPoint(e, state, title, assignedTo, description, dueDate);
                    return;
                }

                if (task.Column == null)
                {
                    UpdateTask(task, state, title, assignedTo, description, dueDate);
                    return;
                }

                if (state == TaskState.Done && task.State is (TaskState.Open or TaskState.InProgress))
                {
                    MoveTaskToState(task, state);
                    return;
                }
                return;
            }
            
            task?.InDB().UnsafeUpdate(t => t.CreatedFrom, t => null);
        };

        new Graph<ICreateTaskEntity>.Execute(TaskManagementOperation.UpdateRelatedTask)
        {
            CanBeModified = true,
            Execute = (e, _) => 
            { 
                if(e is ProtocolPointEntity pp)
                {
                    var task = pp.ChainTask();
                    if (task == null)
                        return;
                    var state = pp.DoneOn.HasValue ? TaskState.Done : ProtocolPointStateToTaskState(pp.State);
                    var (title, assignedTo, description, dueDate) = GetProtocolPointTaskData(pp);
                    UpdateTask(task, state, title, assignedTo, description, dueDate);
                }
                else if(e is ProjectWorkPackageEntity pwp)
                {
                    var task = pwp.Task();
                    if (task == null)
                        return;
                    var state = WorkPackageProgressToTaskState(pwp.Progress);
                    UpdateTask(task, state, pwp.Title, null, pwp.Description, pwp.EndDate);
                }
                else
                {
                    throw new InvalidOperationException("Unexpected type: " + e.GetType().FullName);
                }
            },
        }.Register();

        foreach (var type in sb.Schema.FindImplementations((TaskEntity t) => t.CreatedFrom).Types)
        {
            giRegisterPreUnsafeDelete.GetInvoker(type)(sb);
        }

        Schema.Current.EntityEvents<ProjectWorkPackageEntity>().Saved += (e, args) =>
        {
            if (e.Milestone != null || (e.StartDate.HasValue && e.StartDate == e.EndDate))
                return;

            var task = e.Task();
            var state = WorkPackageProgressToTaskState(e.Progress);
            if (task == null )
            {
                e.CreateTask(domain: e.ProjectPlan.InDB(pp => pp.Project), title: e.Title, description: e.Description, dueDate: e.EndDate,
                    state: state);
                return;
            }

            if (task.Column == null)
            {
                UpdateTask(task, state, e.Title, null, e.Description, e.EndDate);
                return;
            }

            if (task.State != state && task.State != TaskState.Rejected && task.State != TaskState.ArchivedDone)
            {
                MoveTaskToState(task, state, setAsLastTask: true);
                return;
            }
        };

        Schema.Current.EntityEvents<TaskEntity>().Saved += (e, args) =>
        {
            if (Transaction.UserData.TryGetValue("UpdatedTask", out var t) && e.Id.Equals(t))
                return;

            if(e.State != TaskState.InProgress && e.CreatedFrom is Lite<ProjectWorkPackageEntity> lite)
            {
                var currentProgress = lite.InDB(a => a.Progress);
                var progress = e.State == TaskState.Done || e.State == TaskState.ArchivedDone ? 1 : 0;
                if (progress == currentProgress)
                    return;

                var wp = lite.Retrieve();
                wp.Progress = progress;
                wp.Execute(ProjectWorkPackageOperation.Save);
            }
        };
    }

    static void RegisterPreUnsafeDelete<T>(SchemaBuilder sb) where T : Entity, ICreateTaskEntity
    {
        Schema.Current.EntityEvents<T>().PreUnsafeDelete += query =>
        {
            query.Where(e => e.Task() != null).Select(e => e.Task()!).UnsafeUpdate(t => t.CreatedFrom, t => null);
            return null;
        };
    }

    static void CreateTaskFromProtocolPoint(ProtocolPointEntity pp, TaskState state, string title, Lite<UserEntity>? assignedTo, string description, DateTime? dueDate)
    {
        pp.CreateTask(domain: pp.Domain, title: title, description: description, assignedTo: assignedTo, 
            dueDate: dueDate, state: state);
    }

    static void UpdateTask(TaskEntity task, TaskState state, string title, Lite<UserEntity>? assignedTo, string? description, DateTime? dueDate)
    {
        Transaction.UserData["UpdatedTask"] = task.Id;
        task.State = state;
        task.Title = title;
        if (assignedTo != null)
            task.AssignedTo = assignedTo;
        task.Description = description;
        task.DueDate = dueDate;
        task.Execute(TaskOperation.Save);
    }

    static (string title, Lite<UserEntity>? assignedTo, string description, DateTime? dueDate) GetProtocolPointTaskData(ProtocolPointEntity pp)
    {
        var title = ExcelHelpers.ConvertHtmlToPlainText(pp.Description).Split('\n').First();
        var assignedTo = pp.Responsible is Lite<MemberEntity> m ?
            pp.Domain.RetrieveFromCache().Members().Single(dm => dm.Is(m)).User :
                pp.MeetingProtocol != null ?
                    (Lite<UserEntity>)pp.MeetingProtocol.Retrieve().OperationLogs().First().User :
                        (Lite<UserEntity>?)null;
        var description = pp.Description;
        var dueDate = pp.Deadline?.ToDateTime(new TimeOnly(23, 59), DateTimeKind.Local).ToUniversalTime();
        
        return (title, assignedTo, description, dueDate);
    }

    static void MoveTaskToState(TaskEntity task, TaskState state, bool setAsLastTask = false)
    {
        Transaction.UserData["UpdatedTask"] = task.Id;
        if (task.Column != null)
        {
            var column = task.Column.Board.RetrieveFromCache().Columns.OrderBy(c => c.Order).First(c => c.TaskState == state);
            task.Execute(TaskOperation.Move, new TaskMoveOptionsModel { Column = column.ToLite(), SetAsLastTask = setAsLastTask });
            return;
        }

        task.State = state;
        task.Execute(TaskOperation.Save);
    }

    public static TaskState ProtocolPointStateToTaskState(ProtocolPointState state)
    {
        switch (state)
        {
            case ProtocolPointState.Open:
                return TaskState.Open;
            case ProtocolPointState.InProgress:
                return TaskState.InProgress;
            case ProtocolPointState.Done:
                return TaskState.Done;
            case ProtocolPointState.OnHold:
                return TaskState.Rejected;
            default:
                return TaskState.Open;
        }
    }

    public static TaskState WorkPackageProgressToTaskState(decimal progress)
    {
        if (progress <= 0)
            return TaskState.Open;

        if (progress >= 1)
            return TaskState.Done;

        return TaskState.InProgress;
    }
}
