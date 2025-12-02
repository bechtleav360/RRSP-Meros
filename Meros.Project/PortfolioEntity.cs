using Signum.Authorization;

namespace Meros.Project;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class PortfolioEntity : Entity, IDomainEntity
{    
    [StringLengthValidator(Max = 100), UniqueIndex]
    public string Name { get; set; }

    public DomainState State { get; set; }

    public PortfolioType Type { get; set; }

    public Lite<PortfolioEntity>? ParentPortfolio { get; set; }
    
    [StringLengthValidator(MultiLine = true)]
    public string? Purpose { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? StrategicAlignment { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? IncludedInScope { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ExcludedFromScope { get; set; }

    [NumberBetweenValidator(2000, 2100)]
    public int? StartYear { get; set; }

    [NumberBetweenValidator(2000, 2100)]
    public int? EndYear { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<PortfolioSteeringCommitteeMemberEmbedded> SteeringCommittee { get; set; } = [];

    public ManagementOfficeEmbedded? ManagementOffice { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? CriticalDependencies { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<DescriptiveItemEmbedded> Reporting { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<DescriptiveItemEmbedded> CommunicationChannels { get; set; } = [];

    public Lite<UserEntity>? Responsible { get; set; }

    [Unit("€")]
    public decimal AverageDailyRate { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Type}: {Name}");
}

[AutoInit]
public static class PortfolioOperation
{
    public static readonly ExecuteSymbol<PortfolioEntity> Archive;
    public static readonly ExecuteSymbol<PortfolioEntity> Reactivate;
    public static readonly ExecuteSymbol<PortfolioEntity> Save;
    public static readonly DeleteSymbol<PortfolioEntity> Delete;
}

public class PortfolioSteeringCommitteeMemberEmbedded : EmbeddedEntity
{
    public Lite<UserEntity> Member { get; set; }

    public bool IsManager { get; set; }
    public bool IsChair { get; set; }

    public override string ToString() => Member.ToString()!;
}

public class ManagementOfficeEmbedded : EmbeddedEntity
{
    public Lite<UserEntity>? Lead { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> Team { get; set; } = [];
}

public class DescriptiveItemEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PortfolioMemberEntity : Entity
{
    public Lite<PortfolioEntity> Portfolio { get; set; }
    public Lite<UserEntity> User { get; set; }
    public Lite<DomainRoleEntity> Role { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} - {Portfolio} - {Role}");
}

[AutoInit]
public static class PortfolioMemberOperation
{
    public static readonly ExecuteSymbol<PortfolioMemberEntity> Save;
    public static readonly DeleteSymbol<PortfolioMemberEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class ProgramEntity : Entity, IDomainEntity
{
    [UniqueIndex]
    [StringLengthValidator(Min = 3, Max = 100)]
    public string Name { get; set; }

    public Lite<UserEntity>? Manager { get; set; }

    public DomainState State { get; set; }

    public ProjectPhase? Phase { get; set; }

    public DateOnly? PlannedStartDate { get; set; }

    public DateOnly? PlannedEndDate { get; set; }

    public Lite<PortfolioEntity>? Portfolio { get; set; }

    public decimal AverageDailyRate { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    protected override bool IsPropertyReadonly(PropertyInfo pi)
    {
        if (pi.Name == nameof(Portfolio))
            return true;

        return base.IsPropertyReadonly(pi);
    }
}

[AutoInit]
public static class ProgramOperation
{
    public static readonly ExecuteSymbol<ProgramEntity> Archive;
    public static readonly ExecuteSymbol<ProgramEntity> Reactivate;
    public static readonly ExecuteSymbol<ProgramEntity> Save;
    public static readonly DeleteSymbol<ProgramEntity> Delete;
}

public enum PortfolioType
{
    Portfolio,
    OrganizationalPortfolio
}

public enum PortfolioQuery
{
    PortfolioProjectStatusReports,
    Domains,
}

public enum ProgramMessage
{ 
    ActivePrograms,
}

public enum PortfolioMessage
{
    Overview,
    Scope,
    ObjectivesAndSuccessCriteria,
    Components,
    GovernanceStructure,
    ResourcesAndBudget,
    CommunicationAndReporting,
    Hierarchy,
    PlanOverview,
    Progress,
    ProgramModuleIsNotUsableInProjectDomain,
    PortfolioModuleIsOnlyUsableInPortfolioDomain,
    StartDate,
    EndDate,
    ActivePortfolios
}

public class PortfolioLiteModel : ModelEntity
{
    public string Name { get; set; }
    public PortfolioType Type { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}


public class ProjectPortfolioMixin : MixinEntity
{
    ProjectPortfolioMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [ImplementedBy(typeof(PortfolioEntity), typeof(ProgramEntity))]
    public Lite<IDomainEntity>? ParentDomain { get; set; }

    protected override bool IsPropertyReadonly(PropertyInfo pi)
    {
        if(pi.Name is nameof(ParentDomain))
                return true;

        return base.IsPropertyReadonly(pi);
    }
}


public class DomainRolePortfolioMixin : MixinEntity
{
    DomainRolePortfolioMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public AccessLevel Portfolio { get; set; }

    public AccessLevel Program { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        var dr = (DomainRoleEntity)MainEntity;

        if (pi.Name == nameof(Portfolio) && Portfolio != AccessLevel.None)
            return dr.CompatibleWith(pi, typeof(PortfolioEntity));

        if (pi.Name == nameof(Program) && Program != AccessLevel.None)
            return dr.CompatibleWith(pi, typeof(ProgramEntity));

        return base.PropertyValidation(pi);
    }
}


[EntityKind(EntityKind.System, EntityData.Master)]
public class DomainParentEntity : Entity
{
    [UniqueIndex]
    [ImplementedBy(typeof(PortfolioEntity), typeof(ProgramEntity), typeof(ProjectEntity))]
    public Lite<IDomainEntity> Child { get; set; }

    [ImplementedBy(typeof(PortfolioEntity), typeof(ProgramEntity))]
    public Lite<IDomainEntity> Parent { get; set; }
}

[AutoInit]
public static class DomainParentOperation
{
    public static readonly ExecuteSymbol<DomainParentEntity> Save;
    public static readonly DeleteSymbol<DomainParentEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class DomainReportingParentEntity : Entity
{
    public Lite<IDomainEntity> Child { get; set; }
    public Lite<IDomainEntity> Parent { get; set; }
}

[AutoInit]
public static class DomainReportingParentOperation
{
    public static readonly ExecuteSymbol<DomainReportingParentEntity> Save;
    public static readonly DeleteSymbol<DomainReportingParentEntity> Delete;
}
