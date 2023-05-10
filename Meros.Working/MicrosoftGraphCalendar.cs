using Microsoft.Graph;
using Microsoft.Graph.Models;
using Signum.Authorization.ActiveDirectory;

namespace Agile360.Working;

public class MicrosoftGraphCalendar
{
    public static async Task<List<OutlookEvent>> GetEvents(DateOnly date, string accessToken, CancellationToken token)
    {
        var config = Starter.Configuration.Value.ActiveDirectory;
        
        GraphServiceClient graphClient = new GraphServiceClient(new AccessTokenCredential(accessToken));

        if (UserADMixin.CurrentOID == null)
            throw new InvalidOperationException("Current user has no OID");

        //var user = await graphClient.Me.Request().GetAsync();

        var result = await graphClient.Me.Calendar.CalendarView
            .GetAsync(a =>
            {
                a.QueryParameters.StartDateTime = ((DateTimeOffset)date.ToDateTime()).ToString("u").TrimEnd('Z');
                a.QueryParameters.EndDateTime = ((DateTimeOffset)date.AddDays(1).ToDateTime()).ToString("u").TrimEnd('Z');
                a.QueryParameters.Top = 1000;
            });

        return result!.Value!.Select(a => new OutlookEvent
        {
            Id = a.Id!,
            IsFullDay = a.IsAllDay ?? false,
            SeriesMasterId = a.SeriesMasterId,
            ICalUId = a.ICalUId,
            Subject = a.Subject!,
            WebLink = a.WebLink!,
            Start = a.Start.ToDateTime(),
            End = a.End.ToDateTime(),
            IsCancelled = a.IsCancelled,
            Attendees = a.Attendees!.Select(a => new EventAttendee { EmailAddress = a.EmailAddress!.Address!, Name = a.EmailAddress!.Name! }).ToList(),
        }).ToList();
    }

    public static async Task<List<OutlookEvent>> GetRangeEvents(DateOnly start, DateOnly end, string accessToken, CancellationToken token)
    {
        var config = Starter.Configuration.Value.ActiveDirectory;

        GraphServiceClient graphClient = new GraphServiceClient(new AccessTokenCredential(accessToken));

        if (UserADMixin.CurrentOID == null)
            throw new InvalidOperationException("Current user has no OID");

        //var user = await graphClient.Me.Request().GetAsync();

        var result = await graphClient.Me.Calendar.CalendarView.GetAsync(a =>
        {
            a.QueryParameters.StartDateTime = ((DateTimeOffset)start.ToDateTime()).ToString("u").TrimEnd('Z');
            a.QueryParameters.EndDateTime = ((DateTimeOffset)end.AddDays(1).ToDateTime()).ToString("u").TrimEnd('Z');
            a.QueryParameters.Top = 1000;
        });

        return result!.Value!.Select(a => new OutlookEvent
        {
            Id = a.Id!,
            IsFullDay = a.IsAllDay ?? false,
            SeriesMasterId = a.SeriesMasterId,
            ICalUId = a.ICalUId,
            Subject = a.Subject!,
            WebLink = a.WebLink!,
            Start = a.Start.ToDateTime(),
            End = a.End.ToDateTime(),
            IsCancelled = a.IsCancelled,
            Attendees = a.Attendees!.Select(a => new EventAttendee { EmailAddress = a.EmailAddress!.Address!, Name = a.EmailAddress!.Name! }).ToList(),
        }).ToList();
    }

    public static async Task<List<OutlookEvent>> SyncOutlookVacations(string accessToken, CancellationToken token)
    {
        var config = Starter.Configuration.Value.ActiveDirectory;

        GraphServiceClient graphClient = new GraphServiceClient(new AccessTokenCredential(accessToken));

        if (UserADMixin.CurrentOID == null)
            throw new InvalidOperationException("Current user has no OID");

        //var user = await graphClient.Me.Request().GetAsync();

        var start = Clock.Now.MonthStart().AddMonths(-1);
        var end = Clock.Now.AddMonths(4).MonthStart();

        var result = await graphClient.Me.Calendar.CalendarView.GetAsync(a =>
        {
            a.QueryParameters.StartDateTime = ((DateTimeOffset)start).ToString("u").TrimEnd('Z');
            a.QueryParameters.EndDateTime = ((DateTimeOffset)end).ToString("u").TrimEnd('Z');
            a.QueryParameters.Filter = "subject ne null and startsWith(subject, 'Abwesend ')";
            a.QueryParameters.Top = 1000;
        });

        return result!.Value!.Select(a => new OutlookEvent
        {
            Id = a.Id!,
            IsFullDay = a.IsAllDay ?? false,
            SeriesMasterId = a.SeriesMasterId,
            ICalUId = a.ICalUId,
            Subject = a.Subject!,
            WebLink = a.WebLink!,
            Start = a.Start!.ToDateTime(),
            End = a.End!.ToDateTime(),
            IsCancelled = a.IsCancelled,
            Attendees = a.Attendees!.Select(a => new EventAttendee { EmailAddress = a.EmailAddress!.Address!, Name = a.EmailAddress!.Name! }).ToList(),
        }).ToList();
    }
}

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
public class OutlookEvent
{
    public string Id { get; internal set; }
    public string? SeriesMasterId { get; internal set; }
    public string? ICalUId { get; internal set; }
    public string Subject { get; internal set; }
    public DateTime Start { get; internal set; }
    public DateTime End { get; internal set; }
    public bool IsFullDay { get; internal set; }
    public string WebLink { get; internal set; }
    public bool? IsCancelled { get; internal set; }
    public List<EventAttendee> Attendees { get; internal set; }
}

public class EventAttendee
{
    public string EmailAddress;
    public string Name;
}
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

