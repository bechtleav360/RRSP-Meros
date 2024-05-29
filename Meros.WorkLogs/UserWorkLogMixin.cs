using DocumentFormat.OpenXml.Wordprocessing;
using Meros.WorkLogs.Documents;
using Signum.Authorization;

namespace Meros.WorkLogs;

public class UserWorkLogMixin : MixinEntity
{
    UserWorkLogMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<UserContractEntity>? Contract { get; set; }

    public int? ResourceNumber { get; set; }

    [StringLengthValidator(Max = 50)]
    public string? Position { get; set; }

    public Lite<SpecialResourceEntity>? SpecialResource { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? DLNName { get; set; }

    public TypicalDayEmbedded TypicalDay { get; set; } = new TypicalDayEmbedded();

    public Lite<UserEntity>? Principal { get; set; }

    public ProductionUnit? ProductionUnit { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal YearlyTarget { get; set; }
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

public enum ProductionUnit
{
    OPS,
    DEV,
    BIZ
}

