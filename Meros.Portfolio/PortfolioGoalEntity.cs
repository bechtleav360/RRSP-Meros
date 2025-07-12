using Meros.Project;
using Microsoft.SqlServer.Types;
using Signum.Authorization;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PortfolioGoalEntity : Entity
{
    public Lite<PortfolioEntity> Portfolio { get; set; }

    [StringLengthValidator()]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    public DateOnly? Deadline { get; set; }

    public Lite<UserEntity>? AcceptedBy { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? OtherInformation { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<GoalKeyResultEmbedded> KeyResults { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Title}");
}

[AutoInit]
public static class PortfolioGoalOperation
{
    public static readonly ExecuteSymbol<PortfolioGoalEntity> Save;
    public static readonly DeleteSymbol<PortfolioGoalEntity> Delete;
}

public class GoalKeyResultEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    public DateOnly TargetDate { get; set; }
}
