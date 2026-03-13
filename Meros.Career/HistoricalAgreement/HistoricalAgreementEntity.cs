using Signum.Authorization;
using Signum.Files;
using Signum.Processes;
using Signum.Scheduler;
using Signum.Word;

namespace Meros.Career.HistoricalAgreement;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class HistoricalAgreementEntity : Entity
{
    public Lite<UserEntity> User { get; set; }
    public DateOnly AgreedOn { get; set; }
    public Lite<UserEntity>? Principal { get; set; }

    [DefaultFileType(nameof(HistoricalAgreementFileType.DocumentFileType), nameof(HistoricalAgreementFileType))]
    public FilePathEmbedded? Document { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} - {AgreedOn}");
}

[AutoInit]
public static class HistoricalAgreementOperation
{    
    public static readonly ExecuteSymbol<HistoricalAgreementEntity> Save;
    public static readonly DeleteSymbol<HistoricalAgreementEntity> Delete;
}

[AutoInit]
public static class HistoricalAgreementFileType
{
    public static FileTypeSymbol DocumentFileType;
}
