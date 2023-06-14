using Meros.Project.Orders;
using Signum.Authorization;
using Signum.Files;
using Signum.Word;

namespace Meros.WorkLogs.Documents;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class BillingDocumentEntity : Entity
{
    public DateTime CreationDate { get; private set; } = Clock.Now;

    public Lite<OrderEntity> Order { get; set; }


    [UniqueIndex(AllowMultipleNulls = true)]
    public Guid? LegacyId { get; set; }

    public DateOnly StartTime { get; set; }

    public DateOnly EndTime { get; set; }

    [AutoExpressionField]
    public bool IsMultiMonth => As.Expression(() => StartTime.AddMonths(1) < EndTime);

    [AutoExpressionField]
    public DateOnly EndTimeMinusOneDay => As.Expression(() => EndTime.AddDays(-1));

    public DateOnly? SignatureDate { get; set; }

    public DateTime? GeneratedOn { get; set; }
    public DateTime? SignatureRequestedOn { get; set; }
    public DateTime? SignedOn { get; set; }
    public DateTime? SentToAccountingOn { get; set; }

    [Ignore, QueryableProperty] //virtual Mlist
    public MList<BillingDocumentFileEntity> GeneratedFiles { get; set; } = new MList<BillingDocumentFileEntity>();

    [DefaultFileType(nameof(BillingDocumentFileType.BillingDocument), nameof(BillingDocumentFileType))]
    public MList<FilePathEmbedded> SignedFiles { get; set; } = new MList<FilePathEmbedded>();

    public BillingDocumentState State { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Order} {StartTime}{(IsMultiMonth ? ("-" + EndTimeMinusOneDay) : "")}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(GeneratedFiles))
        {
            return (pi, GeneratedFiles).IsSetOnlyWhen(State >= BillingDocumentState.Generated);
        }

        if (pi.Name == nameof(SignedFiles))
        {
            if (State >= BillingDocumentState.Signed)
            {
                if (SignedFiles.IsEmpty())
                    return ValidationMessage._0IsEmpty.NiceToString(pi.NiceName());
            }
            else
            {
                if (SignedFiles.Any() && !Validator.InModelBinder)
                    return ValidationMessage._0ShouldBeEmpty.NiceToString(pi.NiceName());
            }
        }

        if (pi.Name == nameof(GeneratedOn))
            return (pi, GeneratedOn).IsSetOnlyWhen(State >= BillingDocumentState.Generated);

        if (pi.Name == nameof(SignatureRequestedOn))
            return (pi, SignatureRequestedOn).IsSetOnlyWhen(State >= BillingDocumentState.SignatureRequested);

        if (pi.Name == nameof(SignedOn))
            return (pi, SignedOn).IsSetOnlyWhen(State >= BillingDocumentState.Signed);

        if (pi.Name == nameof(SentToAccountingOn))
            return (pi, SentToAccountingOn).IsSetOnlyWhen(State >= BillingDocumentState.SentToAccounting);

        return base.PropertyValidation(pi); 
    }

    [AutoExpressionField]
    public DateTime? LastActionDate => As.Expression(() => 
    this == null ? (DateTime?)null :
    State == BillingDocumentState.Draft ? CreationDate :
    State == BillingDocumentState.Generated ? GeneratedOn :
    State == BillingDocumentState.SignatureRequested ? SignatureRequestedOn :
    State == BillingDocumentState.Signed ? SignedOn :
    State == BillingDocumentState.SentToAccounting ? SentToAccountingOn :
    (DateTime?)null
    );
}


[EntityKind(EntityKind.Part, EntityData.Transactional)]
public class BillingDocumentFileEntity : Entity
{
    [NotNullValidator(Disabled = true)]
    public Lite<BillingDocumentEntity> BillingDocument { get; set; }

    public Lite<OrderPositionEntity> OrderPosition { get; set; }

    public Lite<UserEntity> User { get; set; }

    [DefaultFileType(nameof(BillingDocumentFileType.BillingDocument), nameof(BillingDocumentFileType))]
    public FilePathEmbedded? File { get; set; }
}


[AutoInit]
public static class BillingDocumentFileType
{
    public static readonly FileTypeSymbol BillingDocument;
    public static readonly FileTypeSymbol BillingDocumentWeak;
}

[AutoInit]
public static class BillingDocumentOperation
{
    public static readonly ConstructSymbol<BillingDocumentEntity>.FromMany<WorkLogEntity> CreateBillingDocument;
    public static readonly ExecuteSymbol<BillingDocumentEntity> Save;
    public static readonly ExecuteSymbol<BillingDocumentEntity> Generate;
    public static readonly ExecuteSymbol<BillingDocumentEntity> Rollback;
    public static readonly ExecuteSymbol<BillingDocumentEntity> RequestSignature;
    public static readonly ExecuteSymbol<BillingDocumentEntity> Sign;
    public static readonly ExecuteSymbol<BillingDocumentEntity> SendToAccounting;
    public static readonly DeleteSymbol<BillingDocumentEntity> Delete;
}

public enum BillingDocumentMessage
{
    [Description("Generate and Combine PDFs")]
    GenerateAndCombinePDFs,
}

public enum BillingDocumentState
{
    Draft,
    Generated,
    SignatureRequested,
    Signed,
    SentToAccounting,
}

public class OrderTemplateMixin : MixinEntity
{
    OrderTemplateMixin(ModifiableEntity mainEntity, MixinEntity? next) : base(mainEntity, next)
    {
    }

    [StringLengthValidator(Max = 100)]
    public string? AccountingKeyword { get; set; }

    [StringLengthValidator(Max = 20)]
    [Format(FormatAttribute.Color)]
    public string? ColorForBilling { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(AccountingKeyword) && string.IsNullOrEmpty(AccountingKeyword) && this.MainEntity is WordTemplateEntity &&
            ((WordTemplateEntity)this.MainEntity).Query != null &&
            ((WordTemplateEntity)this.MainEntity).Query.Key == QueryUtils.GetKey(typeof(BillingDocumentFileEntity)))
        {
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());
        }

        return base.PropertyValidation(pi);
    }
}


public class OrderDocumentMixin : MixinEntity
{
    OrderDocumentMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<WordTemplateEntity>? WordTemplate { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(WordTemplate) && this.MainEntity is OrderEntity &&
            ((OrderEntity)this.MainEntity).State == OrderState.Active)
        {
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());
        }

        return base.PropertyValidation(pi);
    }
}
