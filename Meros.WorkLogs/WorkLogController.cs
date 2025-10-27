using DocumentFormat.OpenXml.EMMA;
using Meros.Project;
using Meros.Project.Orders;
using Meros.Tasks;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using Signum.Authorization.ActiveDirectory;
using Signum.Excel;
using Signum.Translation;
using Signum.Translation.Translators;
using System.ComponentModel.DataAnnotations;
using System.IO;

namespace Meros.WorkLogs;

public class WorkLogController : ControllerBase
{
    [HttpPost("api/workLogs")]
    public Dictionary<string/*DateOnly*/, decimal> GetWorkingHours([FromBody, Required] CalendarModelEntiy calendarModel)
    {
        var workLogs = Database.Query<WorkLogEntity>()
            .Where(wl => calendarModel.StartDate <= wl.Date && wl.Date < calendarModel.EndDate && wl.User.Is(calendarModel.User) && !wl.IsExtension)
            .GroupBy(wl => wl.Date)
            .Select(gr => KeyValuePair.Create(gr.Key.ToString("o"), gr.Sum(w => w.Duration)))
            .ToDictionaryEx();

        return workLogs;
    }

    [HttpPost("api/workLocationLogs")]
    public Dictionary<string/*DateOnly*/, WorkLocationLogEntity> GetWorkLocationLogs([FromBody, Required] CalendarModelEntiy calendarModel)
    {
        var workLocationLogs = Database.Query<WorkLocationLogEntity>()
            .Where(wll => calendarModel.StartDate <= wll.Date && wll.Date < calendarModel.EndDate && wll.User.Is(calendarModel.User))
            .Select(wll => KeyValuePair.Create(wll.Date.ToString("o"), wll))
            .ToDictionaryEx();

        return workLocationLogs;
    }

    [HttpPost("api/tfsProjects")]
    public TFSProjects? GetTFSProjects([FromBody, Required] Lite<UserEntity> user)
    {
        return TFSGitExplorer.GetProjects(user);
    }

    [HttpPost("api/tfsCommits")]
    public List<TFSGitCommit>? GetTFSCommits([FromBody, Required] TFSCommitsRequest req, CancellationToken token)
    {
        return TFSGitExplorer.GetCommits(req.CommiterEmail, req.ProjectGuid, req.FromRepo, req.NumRepos, req.Date, token);
    }

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
    public class TFSCommitsRequest
    {
        public string CommiterEmail;
        public Guid ProjectGuid;
        public DateOnly Date;
        public int FromRepo;
        public int NumRepos;
    }
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

    [HttpPost("api/events")]
    public Task<List<OutlookEvent>> GetEvents([FromBody, Required] EventsRequest req, CancellationToken token)
    {
        if (UserADMixin.CurrentOID == null)
            return Task.FromResult<List<OutlookEvent>>([]);

        return MicrosoftGraphCalendar.GetEvents(req.Date, req.AuthToken, token);
    }

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
    public class EventsRequest
    {
        public string AuthToken;
        public DateOnly Date;
    }
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

    [HttpPost("api/getTypeHours")]
    public Dictionary<string /*DateOnly*/, Dictionary<OrderPositionType, decimal>> GetTypeHours([FromBody, Required] CalendarModelEntiy calendarModel)
    {
        var typeHours = Database.Query<WorkLogEntity>()
            .Where(wl => calendarModel.StartDate <= wl.Date && wl.Date < calendarModel.EndDate && wl.User.Is(calendarModel.User))
            .GroupBy(wl => new { wl.Date, Type = (OrderPositionType?)wl.Billable!.OrderPosition.Entity.Type.Type })
            .Select(g => new { g.Key.Date, g.Key.Type, Duration = g.Sum(wl => wl.Duration) })
            .ToList()
            .GroupBy(g => g.Date)
            .ToDictionary(g => g.Key.ToString("o"), g => g.GroupBy(w => w.Type ?? OrderPositionType.NotBillable).ToDictionary(g2 => g2.Key, g2 => g2.Sum(wl => wl.Duration)));

        return typeHours;
    }

    [HttpPost("api/dayStates")]
    public Dictionary<string /*DateOnly*/, DayState> GetDayStates([FromBody, Required] CalendarModelEntiy calendarModel)
    {
        var workLogs = Database.Query<WorkLogEntity>().Where(wl => wl.User.Is(calendarModel.User) &&
            calendarModel.StartDate <= wl.Date && wl.Date <= calendarModel.EndDate).GroupToDictionary(wl => wl.Date);

        var userDayStates = Database.Query<UserDayStateEntity>()
            .Where(uds => calendarModel.StartDate <= uds.Date && uds.Date < calendarModel.EndDate && uds.User.Is(calendarModel.User)).ToDictionary(uds => uds.Date);

        var dayStates = calendarModel.StartDate.To(calendarModel.EndDate)
            .Select(d => KeyValuePair.Create(d.ToString("o"), new DayState
            {
                UserDayState = userDayStates.TryGetC(d),
                State = workLogs.TryGetC(d) == null ? null :
                    workLogs[d].Any(wl => wl.State == WorkLogState.Rejected) ? WorkLogState.Rejected :
                    workLogs[d].Any(wl => wl.State == WorkLogState.Draft) ? WorkLogState.Draft :
                    WorkLogState.Approved,
                ExceedsConsecutiveTime = workLogs.TryGetC(d)?.Any(wl => wl.Warning == DayLogWarning.ExceedsConsecutiveTimeLimit) ?? false
            }))
            .ToDictionaryEx();

        return dayStates;
    }

    [HttpPost("api/workLogs/projects")]
    public List<Lite<ProjectEntity>?> GetWorkingHoursProjects([FromBody, Required] List<Lite<WorkLogEntity>> workLogs)
    {
        var projects = workLogs.Chunk(1000)
            .SelectMany(gr => Database.Query<WorkLogEntity>().Where(wl => workLogs.Contains(wl.ToLite())).Select(wl => (Lite<ProjectEntity>?)wl.Task.Entity.Domain).Distinct().ToList())
            .Distinct()
            .ToList();

        return projects;
    }

    [HttpPost("api/workLogs/translateComment")]
    public string? TranslateComment([FromBody, Required] string comment)
    {
        if (comment == null || comment == "")
            return "";

        var translator = TranslationLogic.Translators.OfType<DeepLTranslator>().SingleEx();

        var translations = translator.TranslateBatch(new List<string>() { comment }, "EN", "DE");

        return translations != null ? translations.FirstOrDefault() : null;
    }

    [HttpPost("api/workDay")]
    public List<WorkLogProject> WorkDay([FromBody, Required] WorkDayRequestModel workDayRequestModel)
    {
        return Database.Query<WorkLogEntity>()
            .Where(wl => wl.Date == workDayRequestModel.Date && wl.User.Is(workDayRequestModel.User))
            .Select(wl => new WorkLogProject { WorkLog = wl, Project = (Lite<ProjectEntity>)wl.Task.Entity.Domain, OrderPositionType = wl.Billable!.OrderPosition.Entity.Type.Type })
            .ToList();
    }

    [HttpGet("api/showNoWorkLogWarning")]
    public bool ShowNoWorkLogWarning()
    {
        if (!WorkLogLogic.WorkLogWarningConfig)
            return false;

        return !Database.Query<WorkLogEntity>()
            .Where(wl => wl.User.Is(UserEntity.Current) && wl.Date >= Clock.Now.AddDays(-7).ToDateOnly() && wl.Date < Clock.Today)
            .Any();
    }
}

#pragma warning disable CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.
public class WorkLogProject
{
    public WorkLogEntity WorkLog;
    public Lite<ProjectEntity>? Project;
    public OrderPositionType? OrderPositionType;
}

public class DayState
{
    public UserDayStateEntity? UserDayState;
    public WorkLogState? State;
    public bool ExceedsConsecutiveTime;
}
#pragma warning restore CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.
