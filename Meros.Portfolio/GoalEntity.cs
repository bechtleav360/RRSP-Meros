using Meros.Planning.PSC;
using Meros.Project;
using Meros.StatusReport;
using Microsoft.SqlServer.Types;
using Signum.Authorization;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class GoalEntity : Entity
{
    [ImplementedBy(typeof(PortfolioEntity), typeof(ProjectEntity), typeof(ProgramEntity), typeof(InitiationRequestEntity))]
    public Lite<IDomainEntity>? Domain { get; set; }

    [StringLengthValidator()]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    public DateOnly? Deadline { get; set; }

    [Format("p"), DecimalsValidator(4)]
    public decimal? Progress { get; set; }

    public Lite<UserEntity>? AcceptedBy { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? OtherInformation { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<ChildGoalEmbedded> ChildGoals { get; set; } = [];

    [PreserveOrder, NoRepeatValidator, Ignore, QueryableProperty]
    public MList<Lite<GoalEntity>> ParentGoals { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Title}");
}

[AutoInit]
public static class ObjectiveOperation
{
    public static readonly ExecuteSymbol<GoalEntity> Save;
    public static readonly DeleteSymbol<GoalEntity> Delete;
}

public class ChildKeyResultsEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100)]
    public string Title { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public decimal? Weight { get; set; }

    [Format("p"), DecimalsValidator(4)]
    public decimal? Progress { get; set; }
}


public class ChildGoalEmbedded : EmbeddedEntity
{
    public Lite<GoalEntity> Goal { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public decimal? Weight { get; set; }
}

[AutoInit]
public static class ProcesStatusReportObjectivesOperation
{
    public static readonly ExecuteSymbol<StatusReportEntity> PublishToGoals;
}

public class ProjectStatusKeyResultsMixin : MixinEntity
{
    ProjectStatusKeyResultsMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [PreserveOrder, NoRepeatValidator]
    public MList<GoalUpdateEmbedded> Goals { get; set; } = new MList<GoalUpdateEmbedded>();
}

public class GoalUpdateEmbedded : EmbeddedEntity
{
    public Lite<GoalEntity> Goal { get; set; }

    [Format("p"), DecimalsValidator(4)]
    public decimal? Progress { get; set; }
}
