using Meros.Project;
using Meros.Project.Portfolio;
using Meros.Project.Program;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PortfolioExt.Responsibilities;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class DomainResponsibilityEntity : Entity
{
    public DomainLevel DomainLevel { get; set; }

    public DomainResponsibilityLevel Level { get; set; }

    [StringLengthValidator(Max = 30), Translatable]
    public string ShortName { get; set; }

    [StringLengthValidator(Max = 100), Translatable]
    public string Name { get; set; }

    [StringLengthValidator(Max = 100), Translatable]
    public string Description { get; set; }

    [StringLengthValidator(Max = 100), Translatable]
    public string DutyDescription { get; set; }

    [StringLengthValidator(Max = 100)]
    public string IconName { get; set; }

    public bool OnlyOneMember { get; set; }

    public bool DisplayAsOwner { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{DomainLevel} - {Name}");  

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Level) && Level == DomainResponsibilityLevel.ManagementLevel)                
            return DomainResponsibilityMessage.LevelShouldNotBeManagementLevel.NiceToString();
        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class DomainResponsibilityOperation
{
    public static readonly ExecuteSymbol<DomainResponsibilityEntity> Save;
    public static readonly DeleteSymbol<DomainResponsibilityEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class DomainResponsibilityGroupEntity : Entity
{
    [ImplementedBy(typeof(ProjectEntity), typeof(ProgramEntity), typeof(PortfolioEntity))]
    public Lite<IDomainEntity> Domain { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class DomainResponsibilityGroupOperation
{
    public static readonly ExecuteSymbol<DomainResponsibilityGroupEntity> Save;
    public static readonly DeleteSymbol<DomainResponsibilityGroupEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class MemberResponsibilityEntity : Entity
{
    public Lite<MemberEntity> Member { get; set; }
    public Lite<DomainResponsibilityEntity> Responsibility { get; set; }
    public Lite<DomainResponsibilityGroupEntity>? ResponsibilityGroup { get; set; }
}

[AutoInit]
public static class MemberResponsibilityOperation
{
    public static readonly ExecuteSymbol<MemberResponsibilityEntity> Save;
    public static readonly DeleteSymbol<MemberResponsibilityEntity> Delete;
}

public enum DomainResponsibilityMessage
{
    [Description("PMFlex {0} Organizational Chart")]
    PMFlex0OrganizationalChart,
    Level,
    Optional,
    LevelShouldNotBeManagementLevel,
    AGB,
    AppropriateDecisionMakingBody,
    StrategicDecisionsAndInvestments,
    MakesStrategicDecisions,
    [Description("Additionaly report to the following {0}")]
    AdditionallyReportToTheFollowing0,
    [Description("{0} management level (optional)")]
    _0ManagementLevelOptional,
    [Description("Only activate if project status reports are to be published")]
    OnlyActivateIfProjectStatusReportsAreToBePublished,
    [Description("Consolidates project reports for {0}")]
    ConsolidatesProjectReportsFor0,
    GroupSelection,
    SelectTheGroupThatThisMemberBelongsTo,
    RemoveMemberFromRole,
    RemoveParent,
    [Description("Add {0} for reporting to")]
    Add0ForReportingTo,
    ParentIsNotSet,
    [Description("Max. 1 Person")]
    Max1Person,
    Governance
}

public enum DomainResponsibilityLevel
{
    ManagementLevel = 1,
    SteeringLevel,
    ControlLevel,
    AdministrativeLevel,
    ExecutionLevel,
}

public enum ReportingParentQuery
{
    Programs,
    Portfolios
}
