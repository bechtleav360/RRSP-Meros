namespace Meros.WorkLogs;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class BannedWordListEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string ListName { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string BannedWords { get; set; }

    public bool IncludeAllUserNames { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? ExeptTheWords { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => ListName);
}

[AutoInit]
public static class BannedWordListOperation
{
    public static readonly ExecuteSymbol<BannedWordListEntity> Save;
    public static readonly DeleteSymbol<BannedWordListEntity> Delete;
}


public class WorkLogCustomerMixin : MixinEntity
{
    WorkLogCustomerMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<BannedWordListEntity>? BannedWordsInComments { get; set; }
}
