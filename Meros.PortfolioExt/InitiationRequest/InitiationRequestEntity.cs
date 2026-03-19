using Meros.Project;
using Meros.Project.Portfolio;
using Meros.Project.Program;
using Signum.Authorization;

namespace Meros.PortfolioExt.InitiationRequest;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class InitiationRequestEntity : Entity
{
    public DateTime CreationDate { get; private set; } = Clock.Now;

    public InitiationRequestState State { get; set; }

    [AutoExpressionField]
    public bool IsActive => As.Expression(() => State != InitiationRequestState.Approved && State != InitiationRequestState.Declined);
    
    public int? Priority { get; set; }

    [ImplementedBy(typeof(PortfolioEntity), typeof(ProgramEntity))]
    public Lite<IDomainEntity>? ParentDomain  { get; set; }

    [ImplementedBy(typeof(ProjectEntity), typeof(ProgramEntity))]
    public Lite<IDomainEntity> FromDomain { get; set; }

    public bool IsLast { get; set; }

    public Lite<UserEntity>? Manager { get; set; }
    
    [StringLengthValidator(Max = 200)]
    public string Title { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? Initiator { get; set; }

    [StringLengthValidator(Max = 200)]
    [Description("Organization / Unit")]
    public string? OrganizationUnit{ get; set; }

    [StringLengthValidator(Max = 200)]
    public string? Owner { get; set; }

    public DateOnly? DateOfRequest { get; set; }
    
    public DateTime? ApprovedOn { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? SolutionProvider { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? ApprovingAuthority { get; set; }

    [Unit("PD")]
    public int? EstimatedEffort { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? EstimatedEffortComment { get; set; }

    public DateOnly? TargetDeliveryDate { get; set; }

    public ProjectDeliveryType? TypeOfDelivery { get; set; }

    [StringLengthValidator(MultiLine = true)]
    [Description("Context / Situation")]
    public string? ContextSituation{ get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? LegalBasis{ get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Outcomes { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Impact { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? SuccessCriteria { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Assumptions { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Constraints { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Risks { get; set; }


    [StringLengthValidator(MultiLine = true)]
    public string? MessageForRequester { get; set; }
    public Lite<UserEntity>? MessageForRequesterFrom { get; set; }

    [PreserveOrder, NoRepeatValidator, BindParent]
    public MList<InitiationRequestCustomPropertyEmbedded> CustomProperties { get; set; } = new MList<InitiationRequestCustomPropertyEmbedded>();

    [StringLengthValidator(MultiLine = true)]
    public string? DeclineReason { get; set; }

    public DocumentSensitivity? Sensitivity { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Version { get; set; }

    [NoRepeatValidator]
    public MList<PortfolioEvaluationCriteriaValueEmbedded> EvaluationCriteriaValues { get; set; } = [];

    [NoRepeatValidator]
    public MList<PortfolioDimensionScoreEmbedded> EvaluationDimensionScores { get; set; } = [];

    [NumberBetweenValidator(0, 100)]
    public int? TotalScore { get; set; }
    public decimal AverageDailyRate { get; set; }

    protected override bool IsPropertyReadonly(PropertyInfo pi)
    {
        if (pi.Name == nameof(State))
            return true;

        if (pi.Name == nameof(EvaluationCriteriaValues) || pi.Name == nameof(EvaluationDimensionScores) || pi.Name == nameof(TotalScore))
            return !(State == InitiationRequestState.InEvaluation);

        if (pi.Name == nameof(ParentDomain))
            return State != InitiationRequestState.Draft;

        return !(State == InitiationRequestState.Draft);
    }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(ParentDomain))
        {
            if (State != InitiationRequestState.Draft)
            {
                if (ParentDomain == null)
                    return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());
            }

            if(ParentDomain is Lite<ProgramEntity> && FromDomain is Lite<ProgramEntity>)
            {
                return ValidationMessage._0ShouldBe1.NiceToString(pi.NiceName(), typeof(PortfolioEntity).NicePluralName());
            }
        }

        if(pi.Name == nameof(CustomProperties) && ParentDomain != null && State is InitiationRequestState.Draft or InitiationRequestState.Requested)
        {
            var properties = Database.Query<InitiationRequestPropertyEntity>().Where(cp => cp.Parent.Is(ParentDomain)).ToList();

            var errors = properties.ToDictionaryEx(a => a.ToLite())
                .OuterJoinDictionaryCC(CustomProperties.ToDictionaryEx(a => a.Property.ToLite()), (lite, prop, cp) =>
                {
                    if (prop == null)
                        return InitiationRequestMessage.ExtraProperty0.NiceToString(cp!.Property);

                    if (cp == null)
                        return prop!.IsMandatory && State == InitiationRequestState.Requested && !Validator.InModelBinder ? InitiationRequestMessage.MissingMandatoryProperty0.NiceToString(prop) : null;

                    return null;
                }).Values.Where(a => a.HasText()).ToArray();

            if (errors.Any())
                return errors.ToString(", ");

            return null;
        }

        return base.PropertyValidation(pi);
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Title);
}

public class InitRequestLiteModel : ModelEntity
{
    public string Title { get; set; }
    public DateTime? ApprovedOn { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Title);
}

public enum InitiationRequestMessage
{
    Criteria, 
    Dimension,
    Incoming,
    Outgoing,
    [Description("Extra property '{0}'")]
    ExtraProperty0,
    [Description("Missing mandatory property '{0}'")]
    MissingMandatoryProperty0,
    [Description("Invalid value '{0}' in property '{1}'")]
    InvalidValue0InProperty1,
    [Description("'{0}' already has active initiation requests")]
    _0AlreadyHasActiveInitiationRequest,
    SpecifyThePortfolioOrProgrammInWhichYourProjectShouldBeIncluded,
}

public enum EvaluationValue
{
    Low = 0,
    MediumLow = 1,
    Medium = 2,
    MediumHigh = 3,
    High = 4
}

[AutoInit]
public static class InitiationRequestOperation
{
    public static readonly ConstructSymbol<InitiationRequestEntity>.From<ProjectEntity> CreateInitiationRequestFromProject;
    public static readonly ConstructSymbol<InitiationRequestEntity>.From<ProgramEntity> CreateInitiationRequestFromProgram;
    public static readonly ExecuteSymbol<InitiationRequestEntity> Save;
    public static readonly ExecuteSymbol<InitiationRequestEntity> Request;
    public static readonly ExecuteSymbol<InitiationRequestEntity> BackToRequester;
    public static readonly ExecuteSymbol<InitiationRequestEntity> Rollback;
    public static readonly ExecuteSymbol<InitiationRequestEntity> StartEvaluation;
    public static readonly ExecuteSymbol<InitiationRequestEntity> FinishEvaluation;
    public static readonly ExecuteSymbol<InitiationRequestEntity> ReopenEvaluation;
    public static readonly ExecuteSymbol<InitiationRequestEntity> Approve;
    public static readonly ExecuteSymbol<InitiationRequestEntity> Decline;
    public static readonly ExecuteSymbol<InitiationRequestEntity> Suspend;
    public static readonly ExecuteSymbol<InitiationRequestEntity> Retry;
    public static readonly DeleteSymbol<InitiationRequestEntity> Delete;
}

public class PortfolioDimensionScoreEmbedded : EmbeddedEntity
{
    public Lite<PortfolioEvaluationDimensionEntity> Dimension { get; set; }

    [NumberBetweenValidator(0, 100)]
    public int? Score { get; set; }
}

public class PortfolioEvaluationCriteriaValueEmbedded : EmbeddedEntity
{
    public Lite<PortfolioEvaluationCriteriaEntity> Criteria { get; set; }
    public Lite<PortfolioEvaluationDimensionEntity> Dimension { get; set; }

    public EvaluationValue? Value { get; set; }
}

public enum ProjectDeliveryType
{
    [Description("In-House")]
    InHouse,
    Outsourced,
    Mix,
    [Description("Not-known")]
    NotKnown
}

public enum InitiationRequestState
{
    Draft,
    Requested,
    InEvaluation,
    EvaluationFinished,
    Suspended,
    Approved,
    Declined,
}

public enum DocumentSensitivity
{
    Public,
    Basic,
    High
}


public enum InitiationMessage
{
    [Description("Initial {0} title proposal.")]
    _0TitlePlaceholder,
    [Description("Any person (usually from the business community) can define a project request.")]
    InitiatorPlaceholder,
    [Description("Organisation/Unit requesting the project.")]
    OrganizationUnitPlaceholder,
    [Description("The organisation funding and being the main beneficiary of the outputs of the {0} usually nominates a person as the owner of the {0}, namely the {0} Owner (PO).")]
    _0OwnerPlaceholder,
    [Description("Date that the Project Initiation Request is completed.")]
    DateOfRequestPlaceholder,
    [Description("The organisation, that will execute the project and will be accountable for the deliverables requested by the PO, will nominate a person to act as the supplier, namely the Solution Provider (SP). ")]
    SolutionProviderPlaceholder,
    [Description("The appropriate decision maker as specified in the organisation's governance structure.")]
    ApprovingAuthorityPlaceholder,
    [Description("High level estimates in Person-days. If known, any other costs should be mentioned.")]
    EstimatedEffortPlaceholder,
    [Description("Date that the project delivery is needed.")]
    TargetDeliveryDatePlaceholder,
    [Description("Describe the reason why a {0} should be initiated. Think of the situation that the {0} will address in terms of responding to a business need, or providing an answer to a problem or taking advantage of an opportunity. The context of the {0} can be described by a combination of any of the above scenarios.")]
    ContextSituationPlaceholder0,
    [Description("The legal basis, if any, for the {0} Initiation Request. Provide the link to the organisation's Strategic goals. Can be in the form of a Directive coming from the organisation’s senior management")]
    LegalBasisPlaceholder0,
    [Description("Identify and describe at a high-level the main outcomes that can be expected from the project to be initiated. Think of outcomes as the result of change that the project will implement in the organisation – the future or desired state. It should be possible to link measurable benefits directly to the outcomes.")]
    OutcomesPlaceholder,
    [Description("Describe the impact that the current situation or/and the desired solution will have in terms of the internal perspective of the organisation (impact on processes, people, culture) and in terms of how the situation or/and solution may impact external stakeholders of the organisation. Keep this at a relatively high level.")]
    ImpactPlaceholder,
    [Description("This section should describe the high-level success criteria of the proposed project. Think of success criteria as the criteria based on which the proposed project can be evaluated as a success or a failure. Success criteria may be on scope, schedule and costs")]
    SuccessCriteriaPlaceholder,
    [Description("This section should describe any project assumptions related to business, technology, resources, organisational environment, scope, expectations, or schedules. At this stage, assumptions are considered to be facts (true); however, they need to be further validated to ensure that they are indeed facts. Note that assumptions that have not been validated may become risks.")]
    AssumptionsPlaceholder,
    [Description("Describe any key constraints in areas such as schedule, budget, resources, or products to be used or acquired.  You can also present decisions and compliance related constraints, and constraints that arise from the organisation and external environment as well.")]
    ConstraintsPlaceholder,
    [Description("Add any initial risks that have been identified.  Focus on the business risks.")]
    RisksPlaceholder,

    HighLevel,
    [Description("Business Need/ Problem / Opportunity")]
    BusinessNeedProblemOpportunity,
    [Description("Please provide the reason for declining the request:")]
    PleaseProvideTheReasonForDecliningTheRequest,

    Basic,
    [Description("Enter the basic {0} information according to the PMFlex methodology.")]
    EnterTheBasic0InformationAccordingToThePMFlexMethodology,

    Context,
    [Description("Describe the {0}-specific context and framework conditions.")]
    DescribeThe0SpecificContextAndFrameworkConditions,

    ResscourceAndBudget,
    [Description("Define the financial and human resources for the {0}.")]
    DefineTheFinancialAndHumanResourcesForThe0,

    CustomProperties,
    [Description("Complete the custom properties required by the parent program or portfolio.")]
    CompleteTheCustomPropertiesRequiredByTheParentProgramOrProtfolio,

    Connections,
    [Description("Define the dependencies and connections to other {0}s or systems.")]
    DefineTheDependenciesAndConnectionsToOther0sOrSystems,

    Overview,
    [Description("Review all entries and complete the PMFlex {0} documentation.")]

    ReviewAllEntriesAndCompleteThePMFlex0Documentation,
    [Description("{0} basics")]
    _0Basics,
    [Description("Define the basic properties of the {0}")]
    DefineTheBasicPropertiesOfThe0,
    Responibilities,
    [Description("PMFlex roles and responsibilities")]
    PMFlexRolesAndResponsibilities,
    Back,
    Next,
    ProjectOverview,
    DeliveryDate,
    Effort,
    Manager,
    Portfolio,
    Type, 
    Title,
    [Description("Parent {0}")]
    Parent0,
    [Description("From {0}")]
    From0,
    [Description("The parent {0} {1} defines no custom properties.")]
    TheParent01DefinesNoCustomProperties_G,
    NoParentDomainSelected,
    NoCustomProperties,
    PleaseSelectTheParentDomainToRevealTheCustomProperties,
    [Description("Is there any information you would like to share with the requester?")]  
    IsThereAnyInformationYouWouldLikeToShareWithTheRequester,
    [Description("{0}title")]
    _0TitleLabel,
    [Description("{0} composition")]
    _0Composition,
    [Description("Detach from {0}")]
    DetachFrom0,
    ApprovedInitiationRequest,
    [Description("You are about to remove {0} {1} from this {2}. Do you want to continue?")]
    YouAreAboutToRemove01FromThis2DoYouWantToContinue,
}

public class InitiationRequestCustomPropertyEmbedded : EmbeddedEntity
{
    public InitiationRequestPropertyEntity Property { get; set; }

    [StringLengthValidator(Max = 300)]
    public string Value { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(Value) && Property != null && this.TryGetParentEntity<InitiationRequestEntity>()?.State == InitiationRequestState.Draft)
        {
            switch (Property.Type)
            {
                case InitiationRequestPropertyType.Text: return null;
                case InitiationRequestPropertyType.Select:
                    if(!Property.Options.Any(o => o.Key == Value))
                        return InitiationRequestMessage.InvalidValue0InProperty1.NiceToString(Property, Value);

                    return null;
                case InitiationRequestPropertyType.MultiSelect:

                    var invalidValues = Value.SplitNoEmpty(',').Select(s => s.Trim()).Where(v => !Property.Options.Any(o => o.Key == v)).ToList();
                    if (invalidValues.Any())
                        return InitiationRequestMessage.InvalidValue0InProperty1.NiceToString(invalidValues.ToString(", "), Property);

                    break;
                default:
                    break;
            }
        }

        return base.PropertyValidation(pi);
    }
}


public enum InitiationRequestQuery
{
    InitRequestParents
}
