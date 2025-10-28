using Meros.Project;
using Meros.Project.Customers;
using Meros.Protocol;
using Signum.Authorization;

namespace Meros.Risk;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class RiskEntity : Entity
{
    public Lite<IDomainEntity> Domain { get; set; }

    public Lite<CustomerEntity>? Customer { get; set; }

    public Lite<RiskLibraryEntity>? RiskLibrary { get; set; }

    public DateOnly Date { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public int? RiskNumber { get; set; }

    [StringLengthValidator(Max = 300)]
    public string Title { get; set; }

    public RiskType Type { get; set; }

    public RiskOrigin Origin { get; set; }

    [ImplementedBy(typeof(MemberEntity), typeof(ExternalMemberEntity))]
    public Lite<IDomainMember>? RiskReporter { get; set; }

    public PESTELCategoryType PESTELCategory { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? RiskDescription { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? CauseDescription { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ImpactDescription { get; set; }

    [ImplementedBy(typeof(MemberEntity), typeof(ExternalMemberEntity))]
    public Lite<IDomainMember>? RiskOwner { get; set; }

    [Description("Impact on Time")]
    public bool ImpactOnTime { get; set; }

    [Description("Impact on Budget")]
    public bool ImpactOnBudget { get; set; }

    [Description("Impact on Quality")]
    public bool ImpactOnQuality { get; set; }

    public RiskStatusType Status { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal? Probability { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal? Impact { get; set; }

    public Lite<RiskCategoryEntity>? Category { get; set; }

    public RiskMeasureEmbedded? Preventive { get; set; }

    public RiskMeasureEmbedded? Corrective { get; set; }

    public RiskMeasureType? SelectedMeasure { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal? MeasuredProbability { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal? MeasuredImpact { get; set; }

    public RiskPriorityType? Priority { get; set; }

    public Lite<ProtocolPointEntity>? ProtocolPoint { get; set; }
    
    public Lite<MilestoneEntity>? Milestone{ get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<RiskAssessmentHistoryEmbedded> AssessmentHistory { get; set; } = new MList<RiskAssessmentHistoryEmbedded>();

    [PreserveOrder, NoRepeatValidator]
    public MList<RiskEscalationEmbedded> EscalationHistory { get; set; } = [];

    public EscalationLevel CurrentEscalationLevel { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Title} - {Domain} {Customer}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Preventive) && Preventive == null && SelectedMeasure == RiskMeasureType.Preventive)
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());

        if (pi.Name == nameof(Corrective) && Corrective == null && SelectedMeasure == RiskMeasureType.Corrective)
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());

        return base.PropertyValidation(pi);
    }
}

public class RiskEscalationEmbedded : EmbeddedEntity
{
    public Lite<IDomainEntity> From { get; set; }
    public Lite<IDomainEntity> To { get; set; }
    public DateTime DoneAt { get; set; }
    public Lite<UserEntity> DoneBy { get; set; }
    public EscalationType Type { get; set; }
    public EscalationLevel FromEscalationLevel { get; set; }
}

[AutoInit]
public static class RiskOperation
{
    public static readonly ConstructSymbol<RiskEntity>.From<IDomainEntity> CreateRisk;
    public static readonly ConstructSymbol<RiskEntity>.From<ProtocolPointEntity> CreateRiskFromProtocolPoint;
    public static readonly ConstructSymbol<RiskEntity>.From<MilestoneEntity> CreateRiskFromMilestone;
    public static readonly ConstructSymbol<RiskEntity>.From<RiskEntity> CopyToAnotherProject;
    public static readonly ExecuteSymbol<RiskEntity> Save;
    public static readonly ExecuteSymbol<RiskEntity> Escalate;
    public static readonly ExecuteSymbol<RiskEntity> Deescalate;
    public static readonly DeleteSymbol<RiskEntity> Delete;
}

public enum EscalationType
{
    Escalation,
    Deescalation
}

public class RiskMeasureEmbedded : EmbeddedEntity
{
    [StringLengthValidator(MultiLine = true)]
    public string MeasureDescription { get; set; }

    [Unit("€")]
    public decimal ReducedRiskValue { get; set; }

    [Unit("PD"), Format("0.00")]
    public decimal CostsInPD { get; set; }
}

public class RiskAssessmentHistoryEmbedded : EmbeddedEntity
{
    public DateTime Date { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal? Probability { get; set; }

    [NumberBetweenValidator(0, 1), Format("p0")]
    public decimal? Impact { get; set; }
}

public enum EscalationLevel
{
    Project,
    Program,
    Portfolio,
    SuperPortfolio
}

public enum PESTELCategoryType
{
    Political,
    Econimical,
    Social,
    Technical,
    Ecological,
    Legal,
}

public enum RiskStatusType
{
    Active,
    Inactive,
    Draft,
}

public enum RiskMeasureType
{
    Preventive,
    Corrective,
}

public enum RiskCategoryType
{
    LowRisk,
    MediumRisk,
    SeriousRisk,
    VerySeriousRisk,
}

public enum RiskPriorityType
{
    Low,
    Medium,
    High,
    VeryHigh,
}

public enum RiskType
{
    Risk,
    Chance,
    Issue
}

public enum RiskMessage
{
    [Description("RISK Management")]
    RiskManagement,
    RiskIdentification,
    RiskAssessment,
    PlanningOfMeasures,
    MeasureEvaluation,
    EvaluationBeforeMeasurments,
    EvaluationByMeasuers,
    ImpactValue,
    RiskValue,
    CostOfMeasure,
    MeasuredImpactValue,
    MeasuredRiskValue,
    MeasureDescription,
    MeasureIsNotDefined,
    PreventiveMeasureCost,
    CorrectiveMeasureCost,
    ReducedRiskValue,
    ReducedRiskPercent,
    PreventiveTotalValue,
    CorrectiveTotalValue,
    ExportToPdf,
    [Description("Risk Management settings is empty, please complete the Risk Management settings in the Project.")]
    RiskManagementSettingsIsEmpty,
    GetRiskFromLibrary,
    TotalRiskValue,
    TotalMeasuredRiskValue,
    InvalidDocumentFormat,
    InvalidProejctRiskDocumentFile,
    RiskRegister,
    RiskValuePercent,
    MeasuredRiskValuePercent,
    ExportOnlyPercentToPdf,
    PreventiveReducedRiskValuePercent,
    CorrectiveReducedRiskValuePercent,
    CostOfMeasurePercent,
    ImportFromLibrary,
    ImportFromProtocolPoints,
    Risks,
    Chances,
    ActiveRisks,
    ActiveChances,
    RisksAndChances,
    TotalChanceValue,
    TotalMeasuredChanceValue,
    Escalated,
    OnlyEscalatedRiskCanDeescalte,
    [Description("There is not any escalation to `{0}`")]
    ThereIsNotAnyEscalationTo0,
    ParentPortfolioNotFound,
    OpenRisks,
    [Description("Risk from protocol point: {0}")]
    RiskFromProtocolPoint0
}

public class RiskManagementEmbedded : EmbeddedEntity
{
    public Lite<UserEntity> RiskManager { get; set; }

    [Unit("€")]
    public decimal OverallValue { get; set; }

    public Lite<RiskCategoryTableEntity>? RiskCategoryTable { get; set; }
    public Lite<RiskCategoryTableEntity>? ChanceCategoryTable { get; set; }
}


public class DomainRiskMixin : MixinEntity
{
    DomainRiskMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public RiskManagementEmbedded? RiskManagement { get; set; }
}


public class MilestoneRiskMixin : MixinEntity
{
    MilestoneRiskMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public bool AddToRisk { get; set; }
}


public class ProtocolRiskMixin : MixinEntity
{
    ProtocolRiskMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public bool Risk { get; set; }
}

public enum RiskOrigin 
{
    Internal,
    External
}

public class DomainRoleRiskMixin : MixinEntity
{
    DomainRoleRiskMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public AccessLevel Risk { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        var dr = (DomainRoleEntity)MainEntity;

        if (pi.Name == nameof(Risk) && Risk != AccessLevel.None)
            return dr.CompatibleWith(pi, (RiskEntity r) => r.Domain);

        return base.PropertyValidation(pi);
    }
}
