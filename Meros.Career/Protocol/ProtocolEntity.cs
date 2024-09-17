using Signum.Authorization;

namespace Meros.Career.Protocol;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProtocolEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public DateOnly Date { get; set; } = Clock.Today;

    public ProtocolType Type { get; set; }

    public string Title { get; set; }

    [StringLengthValidator(Max = int.MaxValue, MultiLine = true)]
    public string Text { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} - {Date} - {Title}");
}

[AutoInit]
public static class ProtocolOperation
{
    public static readonly ExecuteSymbol<ProtocolEntity> Save;
    public static readonly DeleteSymbol<ProtocolEntity> Delete;
}

public enum ProtocolType
{
    Feedback,
    InternalNotes
}
