using Meros.Project;
using Signum.Authorization;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PortfolioEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<UserEntity> Responsible { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<PortfolioProjectEntity> Projects { get; set; } = new MList<PortfolioProjectEntity>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class PortfolioOperation
{
    public static readonly ExecuteSymbol<PortfolioEntity> Save;
    public static readonly DeleteSymbol<PortfolioEntity> Delete;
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

[EntityKind(EntityKind.Part, EntityData.Transactional)]
public class PortfolioProjectEntity : Entity
{
    public Lite<ProjectEntity> Project { get; set; }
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
