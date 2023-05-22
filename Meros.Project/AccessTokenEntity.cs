namespace Meros.Project;

[EntityKind(EntityKind.String, EntityData.Master)]
public class AccessTokenEntity : Entity
{
    public AccessTokenTypeSymbol AccessTokenType { get; set; }

    public Lite<ProjectEntity>? Project { get; set; }

    [StringLengthValidator(Min = 10, Max = 100), Format(FormatAttribute.Password)]
    public string PersonalAccessToken { get; set; }

    public string? Email { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{AccessTokenType} {Project}");
}

[EntityKind(EntityKind.SystemString, EntityData.Master, IsLowPopulation = true)]
public class AccessTokenTypeSymbol : Symbol
{
    private AccessTokenTypeSymbol() { }

    public AccessTokenTypeSymbol(Type declaringType, string fieldName) :
        base(declaringType, fieldName)
    {
    }
}

[AutoInit]
public static class AccessTokenOperation
{
    public static readonly ExecuteSymbol<AccessTokenEntity> Save;
    public static readonly DeleteSymbol<AccessTokenEntity> Delete;
}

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

