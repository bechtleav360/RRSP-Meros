using Agile360.Billing;
using Agile360.Working;
using Microsoft.AspNetCore.Mvc;
using Signum.API;
using Signum.Authorization;
using System.ComponentModel.DataAnnotations;

namespace Agile360.App.Development;

public class TaskController : ControllerBase
{
    [HttpGet("api/historyinfo/{taskId}")]
    [EmbeddedPropertyRoute<AttachmentFileResolver>]
    public List<object /*HistoryInfo*/> HistoryInfo(Guid taskId) //https://docs.microsoft.com/en-us/dotnet/standard/serialization/system-text-json-polymorphism
    {
        var task = Lite.Create<TaskEntity>(taskId).Retrieve();

        List<HistoryInfo> history = new List<HistoryInfo>();
        history.AddRange(task.Comments().Select(c => c.ToCommentInfo()));
        history.AddRange(task.Attachments().Where(a => a.Type != AttachmentType.InlineImage).Select(c => c.ToAttachmentInfo()));
        history.AddRange(task.TaskTransitions().Select(c => c.ToTaskTransitionInfo()));
        history = history.OrderByDescending(h => h.CreationDate).ToList();
        return history.Cast<object>().ToList();
    }

    [HttpPost("api/firstColumn")]
    public ColumnEntity? GetFirstColumn([FromBody, Required] Lite<ProjectEntity> proj)
    {
        return Database.Query<BoardEntity>().Where(b => b.Project.Is(proj))
            .OrderBy(a => a.State == BoardState.Active ? 0 : 1)
            .SelectMany(a => a.Columns)
            .Select(c => c.Entity)
            .FirstOrDefault() ??
            Database.Query<ColumnEntity>().Where(c => c.Project.Is(proj)).FirstOrDefault();
    }

    [HttpPost("api/workDay")]
    public List<WorkLogProject> WorkDay([FromBody, Required] WorkDayRequestModel workDayRequestModel)
    {
        return Database.Query<WorkLogEntity>()
            .Where(wl => wl.Date == workDayRequestModel.Date && wl.User.Is(workDayRequestModel.User))
            .Select(wl => new WorkLogProject { WorkLog = wl, Project = wl.Task.Entity.Project, OrderPositionType = wl.Billable!.OrderPosition.Entity.Type })
            .ToList();
    }

#pragma warning disable CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.
    public class WorkLogProject
    {
        public WorkLogEntity WorkLog;
        public Lite<ProjectEntity>? Project;
        public OrderPositionType? OrderPositionType;
    }
#pragma warning restore CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.

    [HttpGet("api/syncState")]
    public SyncState? GetSyncState(int projectId)
    {
        if (ProjectLogic.CurrentSyncs.TryGetValue(Lite.Create<ProjectEntity>(projectId), out var state))
            return state;

        return null;
    }

    [HttpPost("api/cancelSync")]
    public bool CancelSync(int projectId)
    {
        if (ProjectLogic.CurrentSyncs.TryGetValue(Lite.Create<ProjectEntity>(projectId), out var state))
        {
            state.CancellationTokenSource.Cancel();
            return true;
        }

        return false;
    }

    [HttpPost("api/notificatioConfig")]
    public NotificationResult GetNotificationConfig([FromBody, Required] Lite<Entity> target)
    {
        {
            var config = Database.Query<NotificationConfigEntity>().Where(a => a.Target.Is(target) && a.User.Is(UserEntity.Current)).SingleOrDefault();

            if (config != null)
                return new NotificationResult { ReceiveNotifications = config.ReceiveNotifications, Overriden = true };
        }

        if (target is Lite<ColumnEntity> col)
        {
            var c = col.InDB(a => a.Project);

            var config = Database.Query<NotificationConfigEntity>().Where(a => a.Target.Is(c) && a.User.Is(UserEntity.Current)).SingleOrDefault();

            if (config != null)
                return new NotificationResult { ReceiveNotifications = config.ReceiveNotifications };
        }

        if (target is Lite<TaskEntity> t)
        {
            var p = t.InDB(a => new { a.Project, a.Column });

            if (p.Column != null)
            {
                var configCol = Database.Query<NotificationConfigEntity>().Where(a => a.Target.Is(p.Column) && a.User.Is(UserEntity.Current)).SingleOrDefault();

                if (configCol != null)
                    return new NotificationResult { ReceiveNotifications = configCol.ReceiveNotifications };
            }


            var configProj = Database.Query<NotificationConfigEntity>().Where(a => a.Target.Is(p.Project) && a.User.Is(UserEntity.Current)).SingleOrDefault();

            if (configProj != null)
                return new NotificationResult { ReceiveNotifications = configProj.ReceiveNotifications };
        }

        return new NotificationResult { ReceiveNotifications = false };
    }

    [HttpPost("api/boardNotificatioConfig")]
    public BoardNotificaitonResult GetBoardNotificationConfig([FromBody, Required] Lite<BoardEntity> boardLite)
    {
        var board = boardLite.Retrieve();

        var projConfig = Database.Query<NotificationConfigEntity>().Where(a => a.Target.Is(board.Project) && a.User.Is(UserEntity.Current)).SingleOrDefault();

        var columnConfigs = Database.Query<NotificationConfigEntity>()
            .Where(a => board.Columns.Contains(a.Target) && a.User.Is(UserEntity.Current))
            .ToDictionary(a => ((Lite<ColumnEntity>)a.Target).Id, a => a.ReceiveNotifications);

        var defaultColumn = projConfig == null ? new NotificationResult() : new NotificationResult { ReceiveNotifications = projConfig.ReceiveNotifications };

        return new BoardNotificaitonResult
        {
            Project = projConfig == null ? new NotificationResult() : new NotificationResult { ReceiveNotifications = projConfig.ReceiveNotifications, Overriden = true },
            Columns = board.Columns.ToDictionary(a => (int)a.Id, a => columnConfigs.TryGetValue(a.Id, out bool receiveNotifications) ? new NotificationResult { ReceiveNotifications = receiveNotifications, Overriden = true } : defaultColumn)
        };
    }

    [HttpPost("api/changeNotificatioConfig")]
    public void ChangeNotificationConfig([FromBody, Required]Lite<Entity> target)
    {
        var config = Database.Query<NotificationConfigEntity>().Where(a => a.Target.Is(target) && a.User.Is(UserEntity.Current)).SingleOrDefault();

        if (config == null)
        {
            var current = target switch
            {
                Lite<ProjectEntity> => false,
                Lite<ColumnEntity> c => c.InDB(a => a.Project) is var p && (Database.Query<NotificationConfigEntity>().SingleOrDefault(a => a.Target.Is(p) && a.User.Is(UserEntity.Current))?.ReceiveNotifications ?? false),
                Lite<TaskEntity> t => t.InDB(a => a.Project) is var p && (Database.Query<NotificationConfigEntity>().SingleOrDefault(a => a.Target.Is(p) && a.User.Is(UserEntity.Current))?.ReceiveNotifications ?? false),
                _ => throw new UnexpectedValueException(target)
            };

            new NotificationConfigEntity
            {
                User = UserEntity.Current,
                Target = target,
                ReceiveNotifications = !current,
            }.Execute(NotificationConfigOperation.Save);
        }
        else
        {
            if(target is Lite<TaskEntity> t)
            {
                var col = t.InDB(a => a.Column);
                var colConfig = col == null ? null : Database.Query<NotificationConfigEntity>().Where(a => a.Target.Is(col) && a.User.Is(UserEntity.Current)).SingleOrDefault();
                if(colConfig != null && colConfig.ReceiveNotifications == config.ReceiveNotifications)
                {
                    config.ReceiveNotifications = !config.ReceiveNotifications;
                    config.Execute(NotificationConfigOperation.Save);
                    return;
                }
            }

            config.Delete(NotificationConfigOperation.Delete);
        }
    }

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
    public class BoardNotificaitonResult
    {
        public NotificationResult Project;
        public Dictionary<int, NotificationResult> Columns; 
    }

    public class NotificationResult
    {
        public bool Overriden;
        public bool ReceiveNotifications;
    }
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
}
