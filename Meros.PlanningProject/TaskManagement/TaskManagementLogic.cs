using Meros.PlanningProject.PSC;
using Meros.PlanningProject.WorkPackage;
using Meros.Project;
using Meros.Protocol;
using Meros.Tasks;
using Signum.Authorization;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PlanningProject.TaskManagement;
public static class TaskManagementLogic
{
    static readonly TimeOnly EndOfDayTime = new(23, 59);

    static DateTime? DueDateAtUserEndOfDay(DateOnly? date)
    {
        if (date == null)
            return null;

        // Interpret deadline end-of-day in the current user's time zone, then convert to UTC for storage
        var userZone = TimeZoneInfo.Local;
        var local = date.Value.ToDateTime(EndOfDayTime, DateTimeKind.Local);
        var utc = TimeZoneInfo.ConvertTimeToUtc(local, userZone);
        return DateTime.SpecifyKind(utc, DateTimeKind.Utc);
    }

    [AutoExpressionField]
    public static TaskEntity? ChainTask(this ProtocolPointEntity e) =>
        As.Expression(() => Database.Query<ProtocolPointEntity>().Where(pp => pp.ChainId.Equals(e.ChainId) && pp.Task() != null)
        .Select(pp => pp.Task()).SingleOrDefault());

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(ProtocolPointTypeEntity), typeof(ProtocolPointTypeTaskMixin));

        Schema.Current.EntityEvents<ProtocolPointEntity>().Saved += (e, args) =>
        {
            var task = e.ChainTask();
            if (e.Type.Mixin<ProtocolPointTypeTaskMixin>().CreateTask)
            {
                var state = e.DoneOn.HasValue ? TaskState.Done : ProtocolPointStateToTaskState(e.State);
                if (task == null)
                {
                    var title = PSCLogic.ConvertHtmlToPlainText(e.Description).Split('\n').First();
                    var assignedTo = e.Responsible is Lite<MemberEntity> m ? 
                        e.Domain.RetrieveFromCache().Members().Single(dm => dm.Is(m)).User :
                            e.MeetingProtocol != null ? 
                                (Lite<UserEntity>)e.MeetingProtocol.Retrieve().OperationLogs().First().User : 
                                    (Lite<UserEntity>?)null;
                    e.CreateTask(domain: e.Domain, title: title, description: e.Description, assignedTo: assignedTo, dueDate: DueDateAtUserEndOfDay(e.Deadline),
                        state: state);

                    return;
                }

                if (state == TaskState.Done && task.State is (TaskState.Open or TaskState.InProgress))
                {
                    Transaction.UserData["UpdatedTask"] = task.Id;
                    if (task.Column != null)
                    {                        
                        var column = task.Column.Board.RetrieveFromCache().Columns.First(c => c.TaskState == state);
                        task.Execute(TaskOperation.Move, new TaskMoveOptionsModel { Column = column.ToLite() });
                        return;
                    }

                    task.State = state;
                    task.Execute(TaskOperation.Save);
                    return;
                }
                return;
            }
            
            task?.InDB().UnsafeUpdate(t => t.CreatedFrom, t => null);
        };

        Schema.Current.EntityEvents<ProtocolPointEntity>().PreUnsafeDelete += query =>
        {
            query.Where(pp => pp.Task() != null).Select(pp => pp.Task()!).UnsafeUpdate(t => t.CreatedFrom, t => null);
            return null;
        };

        Schema.Current.EntityEvents<ProjectWorkPackageEntity>().Saved += (e, args) =>
        {            
            var task = e.Task();
            var state = WorkPackageProgressToTaskState(e.Progress);
            if (task == null)
            {
                e.CreateTask(domain: e.ProjectPlan.InDB(pp => pp.Project), title: e.Title, description: e.Description, dueDate: e.EndDate,
                    state: state);
                return;
            }

            if (task.State != state && task.State != TaskState.Rejected && task.State != TaskState.ArchivedDone)
            {
                Transaction.UserData["UpdatedTask"] = task.Id;
                if (task.Column != null)
                {
                    var column = task.Column.Board.RetrieveFromCache().Columns.First(c => c.TaskState == state);
                    task.Execute(TaskOperation.Move, new TaskMoveOptionsModel { Column = column.ToLite(), SetAsLastTask = true });
                    return;
                }

                task.State = state;
                task.Execute(TaskOperation.Save);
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

        Schema.Current.EntityEvents<ProjectWorkPackageEntity>().PreUnsafeDelete += query =>
        {
            query.Where(wp => wp.Task() != null).Select(wp => wp.Task()!).UnsafeUpdate(t => t.CreatedFrom, t => null);
            return null;
        };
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
