using Meros.Project;
using Signum.Authorization;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PortfolioEntity : Entity, IProjectRisk
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<UserEntity> Responsible { get; set; }

    [Unit("€")]
    public decimal AverageDailyRate { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<PortfolioProjectEmbedded> Projects { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<PortfolioSteeringCommitteeMemberEmbedded> SteeringCommittee { get; set; } = [];

    [PreserveOrder, NoRepeatValidator]
    public MList<PortfolioEvaluationCriteriaEmbedded> Criterias { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PortfolioOperation
{
    public static readonly ExecuteSymbol<PortfolioEntity> Save;
    public static readonly DeleteSymbol<PortfolioEntity> Delete;
}

public class PortfolioSteeringCommitteeMemberEmbedded : EmbeddedEntity
{
    public Lite<UserEntity> Member { get; set; }

    public bool IsChair { get; set; }

    public bool IsManager { get; set; }
}

public class PortfolioEvaluationCriteriaEmbedded : EmbeddedEntity
{
    public PortfolioEvaluationCriteriaEntity Criteria { get; set; }

    public int? Score { get; set; }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectCategoryEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProjectCategoryOperation
{
    public static readonly ExecuteSymbol<ProjectCategoryEntity> Save;
    public static readonly DeleteSymbol<ProjectCategoryEntity> Delete;
}

public class PortfolioProjectEmbedded : EmbeddedEntity
{
    [ImplementedBy(typeof(ProjectEntity), typeof(FunnelEntryEntity))]
    public Lite<Entity> Project { get; set; }

    public ProjectPriority Priority { get; set; }

    public Lite<ProjectCategoryEntity> Category { get; set; }

    [NumberBetweenValidator(1, 100)]
    public decimal Value { get; set; }

    [NumberBetweenValidator(1, 100)]
    public decimal Complexity { get; set; }
}

public enum ProjectPriority
{
    Low,
    Medium,
    High    
}

public enum PortfolioQuery
{
    PortfolioProjectStatusReports,
}
