namespace Meros.Project;

public enum OutlookEventSelectorMessage
{
    OutlookEvents,
    PleaseSelectAnEvent
}

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
public class OutlookEvent
{
    public string Id { get; set; }
    public string? SeriesMasterId { get; set; }
    public string? ICalUId { get; set; }
    public string Subject { get; set; }
    public DateTime Start { get; set; }
    public DateTime End { get; set; }
    public bool IsFullDay { get; set; }
    public string WebLink { get; set; }
    public bool? IsCancelled { get; set; }
    public List<EventAttendee> Attendees { get; set; }
}

public class EventAttendee
{
    public string EmailAddress;
    public string Name;
}
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

