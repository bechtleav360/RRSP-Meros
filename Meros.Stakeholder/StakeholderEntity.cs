using Meros.Project;
using Meros.Project.Customers;
using Signum.Authorization;
using Signum.Word;

namespace Meros.Stakeholder;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class StakeholderEntity : Entity
{
    [ImplementedBy(typeof(ProjectEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    [ImplementedBy(typeof(MemberEntity), typeof(ExternalMemberEntity))]
    public Lite<IDomainMember>? Member { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Role { get; set; }

    [StringLengthValidator(Max = 100), EMailValidator]
    public string? Email { get; set; }

    [StringLengthValidator(Max = 100), EMailValidator]
    public string? Email2 { get; set; }

    [StringLengthValidator(Max = 100), TelephoneValidator]
    public string? Phone { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? PreferredCommunicationType { get; set; }

    public StakeholderDegreeOfAffectedness? DegreeOfAffectedness { get; set; }

    public StakeholderAffectednessType? TypeOfAffectedness { get; set; }

    [Description("Degree of influence / power")]
    public StakeholderDegreeOfAffectedness? DegreeOfInfluenceOrPower { get; set; }

    public StakeholderConfilictLevel? PotentialForConflict { get; set; }

    [StringLengthValidator(Max = 300, MultiLine =true)]
    public string? Expectations { get; set; }

    public StakeholderBehavioralStrategy? BehavioralStrategy { get; set; }

    public Lite<UserEntity>? Responsible { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true)]
    public string? PartnershipInclusionMeasure { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true)]
    public string? ListeningReactiveMeasure { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true)]
    public string? RestrictiveListeningMeasure { get; set; }

    public StakeholderContactGroup ContactGroup { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name}");

    protected override void PreSaving(PreSavingContext ctx)
    {
        if(DegreeOfAffectedness.HasValue && DegreeOfInfluenceOrPower.HasValue)
        {
            BehavioralStrategy =
                DegreeOfAffectedness.Value < StakeholderDegreeOfAffectedness.Medium && DegreeOfInfluenceOrPower.Value < StakeholderDegreeOfAffectedness.Medium ? StakeholderBehavioralStrategy.Observed :
                DegreeOfAffectedness.Value >= StakeholderDegreeOfAffectedness.Medium && DegreeOfInfluenceOrPower.Value < StakeholderDegreeOfAffectedness.Medium ? StakeholderBehavioralStrategy.Informed :
                DegreeOfAffectedness.Value < StakeholderDegreeOfAffectedness.Medium && DegreeOfInfluenceOrPower.Value >= StakeholderDegreeOfAffectedness.Medium ? StakeholderBehavioralStrategy.Satisfied :
                StakeholderBehavioralStrategy.CloselyManaged;
        }
        base.PreSaving(ctx);
    }
}

[AutoInit]
public static class StakeholderOperation
{
    public static readonly ExecuteSymbol<StakeholderEntity> Save;
    public static readonly DeleteSymbol<StakeholderEntity> Delete;
}

public class StakeholderModel : ModelEntity
{
    public Lite<IDomainEntity> Domain { get; set; }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class StakeholderLogEntity : Entity
{
    public Lite<StakeholderEntity> Stakeholder { get; set; }

    public DateOnly Date { get; set; } 

    [StringLengthValidator(MultiLine = true)]
    public string Comment { get; set; }
}

[AutoInit]
public static class StakeholderLogOperation
{
    public static readonly ConstructSymbol<StakeholderLogEntity>.Simple Create;
    public static readonly ExecuteSymbol<StakeholderLogEntity> Save;
    public static readonly DeleteSymbol<StakeholderLogEntity> Delete;
}

public enum StakeholderMessage
{
    StakeholderManagement,
    Identification,
    MeasurePlanning,
    InfluenceLevel,
    AffectednessLevel,
    PositiveStakeholders,
    NegativeStakeholders,
    StrategyDescription,
    InternalContacts,
    CustomerContacts,
    SupplierContacts,
    PartnerContacts,
    ExportContactList,
    HasStakeHolderAccess,
}

public enum StakeholderDegreeOfAffectedness
{
    VeryLow,    
    Low,
    Neutral,
    Medium,
    High,
    VeryHigh
}

public enum StakeholderAffectednessType
{
    Positive,
    Negative,
}

public enum StakeholderConfilictLevel
{
    Low,
    Medium,
    High,
}

public enum StakeholderBehavioralStrategy
{
    Observed,
    Satisfied,
    Informed,
    CloselyManaged
}

public enum StakeholderContactGroup
{
    Internal,
    Customer,
    Supplier,
    Partner,
}

[AutoInit]
public static class StakeholderPermission
{
    public static PermissionSymbol AccessToStakeholder;
}

public class StakeholderStrategyEmbedded : EmbeddedEntity
{
    [StringLengthValidator(MultiLine = true)]
    public string? Observed { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Satisfied { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Informed { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? CloselyManaged { get; set; }
}


public class ProjectStakeholderMixin : MixinEntity
{
    ProjectStakeholderMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public StakeholderStrategyEmbedded? StakeholderStrategies { get; set; }
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class StakeholderTemplateEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Domain { get; set; }

    public Lite<WordTemplateEntity> Template { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Domain}");
}

[AutoInit]
public static class StakeholderTemplateOperation
{
    public static readonly ExecuteSymbol<StakeholderTemplateEntity> Save;
    public static readonly DeleteSymbol<StakeholderTemplateEntity> Delete;
}

public class DomainRoleStakeholderMixin : MixinEntity
{
    DomainRoleStakeholderMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public AccessLevel Stakeholder { get; set; }
    
    protected override string? PropertyValidation(PropertyInfo pi)
    {
        var dr = (DomainRoleEntity)MainEntity;

        if (pi.Name == nameof(Stakeholder) && Stakeholder != AccessLevel.None)
            return dr.CompatibleWith(pi, (StakeholderEntity r) => r.Domain);

        return base.PropertyValidation(pi);
    }
}
