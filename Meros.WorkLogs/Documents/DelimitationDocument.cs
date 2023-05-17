using Meros.WorkLogs;
using Signum.Authorization;
using Signum.Files;
using Signum.UserQueries;

namespace Meros.WorkLogs.Documents;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class DelimitationDocumentEntity : Entity
{
    public DateTime? GeneratedOn { get; private set; }

    public Lite<UserEntity> CreatedBy { get; set; }

    public DateOnly Month { get; set; } 

    public DelimitationDocumentState State { get; set; }
    
    [DefaultFileType(nameof(DelimitationDocumentFileType.DelimitationDocument), nameof(DelimitationDocumentFileType))]
    public FilePathEmbedded? ExcelAttachment { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{CreatedBy} - {Month.ToShortDateString()}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Month))
        {
            if (Month != Month.MonthStart())
                return ValidationMessage._0ShouldBe12.NiceToString(pi.NiceName(), ComparisonType.EqualTo.NiceToString(), Month.MonthStart());
        }

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class DelimitationDocumentOperation
{
    public static readonly ConstructSymbol<DelimitationDocumentEntity>.FromMany<WorkLogEntity> CreateDelimitaionDocument;
    public static readonly ExecuteSymbol<DelimitationDocumentEntity> Save;
    public static readonly ExecuteSymbol<DelimitationDocumentEntity> Generate;
    public static readonly ExecuteSymbol<DelimitationDocumentEntity> Send;
    public static readonly ExecuteSymbol<DelimitationDocumentEntity> Rollback;
    public static readonly DeleteSymbol<DelimitationDocumentEntity> Delete;
}

public enum DelimitationDocumentState
{
    Draft,
    Generated,
    Sent,
}

public enum DelimitationDocumentMessage
{
    SomeWorkLogsAreNotBillable,
    ThereIsNotAnyBillableWorkLogToGenerateDelimitationLines,
    SomeBillableWorkLogsAreAlreadyConnectedToADelimitationDocument,
    DelimitationUserQueryIsNotDefinedInApplicationConfiguration,
    BillableWorkLogMonth,
    AddBillableWorkLogs,
    RemoveBillableWorkLogs,
}

[AutoInit]
public static class DelimitationDocumentFileType
{
    public static readonly FileTypeSymbol DelimitationDocument;
}

public class AccountingEmbedded : EmbeddedEntity
{
    public Lite<UserQueryEntity>? DelimitationDocumentUserQuery { get; set; }
}
