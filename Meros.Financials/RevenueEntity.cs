using Meros.Project;
using Meros.Project.Customers;
using Signum.Authorization;
using Signum.Word;

namespace Meros.Financials;

[EntityKind(EntityKind.String, EntityData.Master)]
public class RevenueEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }

    [NumberBetweenValidator(2000, 3000)]
    public int Year { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Chapter { get; set; }

    [StringLengthValidator(Max = 300)]
    public string Title { get; set; }

    [DecimalsValidator, Unit("€")]
    public decimal Amount { get; set; }

    public bool IsTransferable { get; set; }

    [Description("EU co-founding")]
    public bool EUCoFounding { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Title);
}

[AutoInit]
public static class RevenueOperation
{
    public static readonly ExecuteSymbol<RevenueEntity> Save;
    public static readonly DeleteSymbol<RevenueEntity> Delete;
}

