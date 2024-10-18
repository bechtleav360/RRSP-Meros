using Meros.Project;
using Microsoft.Graph;
using Microsoft.Graph.Models;
using Signum.Authorization.ActiveDirectory;
using Signum.Authorization.ActiveDirectory.Azure;

namespace Meros.Tasks;

public class MicrosoftGraphCalendar
{
    public static async Task<List<OutlookEvent>> GetEvents(DateOnly date, string accessToken, CancellationToken token)
    {
        var config = SynchronizationLogic.ActiveDirectoryConfig;
        
        GraphServiceClient graphClient = new GraphServiceClient(new AccessTokenCredential(accessToken));

        if (UserADMixin.CurrentOID == null)
            throw new InvalidOperationException("Current user has no OID");

        var result = await graphClient.Me.Calendar.CalendarView
            .GetAsync(a =>
            {
                a.QueryParameters.StartDateTime = date.ToDateTime(DateTimeKind.Utc).AddMicroseconds(1).ToString("o");
                a.QueryParameters.EndDateTime = date.AddDays(1).ToDateTime(DateTimeKind.Utc).AddMicroseconds(-1).ToString("o");
                a.QueryParameters.Top = 1000;
            });

        var events = result!.Value!.Select(a => new OutlookEvent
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
        }).Where(e => e.Start.ToDateOnly() <= date && e.End.ToDateOnly() >= date).ToList();
        return events;
    }

    public static async Task<List<OutlookEvent>> SyncOutlookVacations(string accessToken, CancellationToken token)
    {
        var config = SynchronizationLogic.ActiveDirectoryConfig;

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
            a.QueryParameters.Filter = "subject ne null and (startsWith(subject, 'Abwesend ') or startsWith(subject, 'Vacation'))";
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

