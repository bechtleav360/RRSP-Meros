using DocumentFormat.OpenXml.Wordprocessing;
using Meros.WorkLogs.Documents;
using Signum.Authorization;
using Signum.Scheduler;

namespace Meros.WorkLogs;

public class UserWorkLogMixin : MixinEntity
{
    UserWorkLogMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<UserContractEntity>? Contract { get; set; }

    public int? ResourceNumber { get; set; }

    public Lite<SpecialResourceEntity>? SpecialResource { get; set; }

    public DateOnly? SpecialResourceEndDate { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? DLNName { get; set; }

    public TypicalDayEmbedded TypicalDay { get; set; } = new TypicalDayEmbedded();

    [Unit("Hrs")]
    public int YearlyGoal { get; set; }
}

public class TypicalDayEmbedded : EmbeddedEntity
{
    [TimePrecisionValidator(DateTimePrecision.Minutes)]
    public TimeSpan StartWorkTime { get; set; } = new TimeSpan(8, 30, 0);

    [TimePrecisionValidator(DateTimePrecision.Minutes)]
    public TimeSpan StartLunchTime { get; set; } = new TimeSpan(12, 30, 0);

    [TimePrecisionValidator(DateTimePrecision.Minutes)]
    public TimeSpan EndLunchTime { get; set; } = new TimeSpan(13, 0, 0);

    [TimePrecisionValidator(DateTimePrecision.Minutes)]
    public TimeSpan EndWorkTime { get; set; } = new TimeSpan(17, 0, 0);
}

[EntityKind(EntityKind.Shared, EntityData.Master, IsLowPopulation = true)]
public class UserContractEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [Unit("h"), NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 0)]
    public decimal AverageWorkDay { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name} ({AverageWorkDay}Hs)");
}

[AutoInit]
public static class UserContractOperation
{
    public static readonly ExecuteSymbol<UserContractEntity> Save;
    public static readonly DeleteSymbol<UserContractEntity> Delete;
}

[AutoInit]
public static class SpecialResourceTask
{
    public static SimpleTaskSymbol ClearExpiredSpecialResource;
}
