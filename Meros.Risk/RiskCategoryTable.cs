namespace Meros.Risk;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class RiskCategoryTableEntity : Entity
{
    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string Name { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RiskRangeEmbedded> ImpactRanges { get; set; } = new MList<RiskRangeEmbedded>();

    [PreserveOrder, NoRepeatValidator]
    public MList<RiskRangeEmbedded> ProbabilityRanges { get; set; } = new MList<RiskRangeEmbedded>();

    [NoRepeatValidator, Ignore, QueryableProperty]
    [BindParent, PreserveOrder]
    public MList<RiskCategoryEntity> Categories { get; set; } = new MList<RiskCategoryEntity>();

    [PreserveOrder, NoRepeatValidator]
    public MList<RiskCellEmbedded> Cells { get; set; } = new MList<RiskCellEmbedded>();

    public RiskCategoryTableEntity FillCells()
    {
        var maxPro = ProbabilityRanges.Count - 1;
        var maxImp = ImpactRanges.Count - 1;
        var maxCat = Categories.Count - 1;

        Cells.AddRange(
           ProbabilityRanges
           .OrderByDescending(prob => prob.MaxValue)
           .SelectMany((prob, pi) => ImpactRanges.Select((ir, ii) =>
            {
                var reverseIndex = ProbabilityRanges.Count - 1 - pi;

                return new RiskCellEmbedded
                {
                    Probability = reverseIndex,
                    Impact = ii,
                    Category = (int)Math.Floor(((double)(reverseIndex + ii) / (maxPro + maxImp)) * maxCat)
                };
            })
        ));

        return this;
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(ImpactRanges))
        {
            if (ImpactRanges.Count < 1)
                return RiskCategoryTableMessage.AtLeastOneImpactRangeIsRequired.NiceToString();

            if (ImpactRanges.First().MinValue != 0)
                return RiskCategoryTableMessage.TheMinValueOfFirstRangeShouldBeZero.NiceToString();

            if (ImpactRanges.Last().MaxValue != 1)
                return RiskCategoryTableMessage.TheMaxValueOfLastRangeShouldBeOneHundred.NiceToString();

            decimal prevMax = 0;
            if (ImpactRanges.Count > 1)
            {
                foreach (var r in ImpactRanges)
                {
                    if (r.MinValue > 0 && r.MinValue != prevMax + 0.01m)
                        return RiskCategoryTableMessage.TheMinValueShouldBeEqualToTheMaxValueOfPreviousRangePlusOne.NiceToString();
                    prevMax = r.MaxValue;
                }
            }
        }
        else if (pi.Name == nameof(ProbabilityRanges))
        {
            if (ProbabilityRanges.Count < 1)
                return RiskCategoryTableMessage.AtLeastOneProbabilityRangeIsRequired.NiceToString();

            if (ProbabilityRanges.First().MinValue != 0)
                return RiskCategoryTableMessage.TheMinValueOfFirstRangeShouldBeZero.NiceToString();

            if (ProbabilityRanges.Last().MaxValue != 1)
                return RiskCategoryTableMessage.TheMaxValueOfLastRangeShouldBeOneHundred.NiceToString();

            decimal prevMax = 0;
            if (ProbabilityRanges.Count > 1)
            {
                foreach (var r in ProbabilityRanges)
                {
                    if (r.MinValue > 0 && r.MinValue != prevMax + 0.01m)
                        return RiskCategoryTableMessage.TheMinValueShouldBeEqualToTheMaxValueOfPreviousRangePlusOne.NiceToString();
                    prevMax = r.MaxValue;
                }
            }
        }
        else if (pi.Name == nameof(Categories))
        {
            if (Categories.Count < 1)
                return RiskCategoryTableMessage.AtLeastOneRiskCategoryIsRequired.NiceToString();
        }

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class RiskCategoryTableOperation
{
    public static readonly ConstructSymbol<RiskCategoryTableEntity>.From<RiskCategoryTableEntity> Clone;
    public static readonly ExecuteSymbol<RiskCategoryTableEntity> Save;
    public static readonly DeleteSymbol<RiskCategoryTableEntity> Delete;
}

public class RiskRangeEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string? Name { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal MinValue { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal MaxValue { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name} {MinValue:p0} - {MaxValue:p0}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(MaxValue) && MaxValue < MinValue)
            return RiskCategoryTableMessage.MaxValueCannotBeSmallerThanMinValue.NiceToString();

        return base.PropertyValidation(pi);
    }
}


[EntityKind(EntityKind.Main, EntityData.Master)]
public class RiskCategoryEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]
    public Lite<RiskCategoryTableEntity> Table { get; set; }

    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string Name { get; set; }

    [StringLengthValidator(Max = 20)]
    [Format(FormatAttribute.Color)]
    public string Color { get; set; }

    [StringLengthValidator(Max = 20)]
    [Format(FormatAttribute.Color)]
    public string? FontColor { get; set; }

    public int Order { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class RiskCategoryOperation
{
    public static readonly ExecuteSymbol<RiskCategoryEntity> Save;
    public static readonly DeleteSymbol<RiskCategoryEntity> Delete;
}

public class RiskCategoryLiteModel : ModelEntity
{
    public string Name { get; set; }

    public string Color { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

public class RiskCellEmbedded : EmbeddedEntity
{
    public int Impact { get; set; }
    public int Probability { get; set; }
    public int Category { get; set; }
}

public enum RiskCategoryTableMessage
{
    Probability,
    Impact,
    AtLeastOneImpactRangeIsRequired,
    AtLeastOneProbabilityRangeIsRequired,
    AtLeastOneRiskCategoryIsRequired,

    [Description("The min value of first range should be 0")]
    TheMinValueOfFirstRangeShouldBeZero,

    [Description("The max value of last range should be 100")]
    TheMaxValueOfLastRangeShouldBeOneHundred,

    TheMinValueShouldBeEqualToTheMaxValueOfPreviousRangePlusOne,

    CalculateCategories,
    MaxValueCannotBeSmallerThanMinValue,

    ModifyingUsedRiskCategoryTableIsNotAllowed,
}

