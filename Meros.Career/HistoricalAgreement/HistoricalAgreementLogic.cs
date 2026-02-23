using Signum.Authorization;
using Signum.Files;

namespace Meros.Career.HistoricalAgreement;

public static class HistoricalAgreementLogic
{

    [AutoExpressionField]
    public static IQueryable<HistoricalAgreementEntity> HistoricalAgreement(this UserEntity e) =>
        As.Expression(() => Database.Query<HistoricalAgreementEntity>().Where(a => a.User.Is(e)));


    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm historicalAgreementFolder)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<HistoricalAgreementEntity>()
            .WithUniqueIndex(p => new { p.User, p.AgreedOn })
            .WithExpressionFrom((UserEntity u) => u.HistoricalAgreement())
            .WithSave(HistoricalAgreementOperation.Save)
            .WithDelete(HistoricalAgreementOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.User,
                e.AgreedOn,
                e.Principal,
                e.Document
            });

        FileTypeLogic.Register(HistoricalAgreementFileType.DocumentFileType, historicalAgreementFolder);
    }
}
