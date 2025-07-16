using Meros.Project;
using Meros.ProjectStatusReport;
using Microsoft.SqlServer.Types;
using Signum.Authorization;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ObjectiveEntity : Entity
{
    [ImplementedBy(typeof(PortfolioEntity), typeof(ProjectInitiationRequestEntity))]
    public Lite<Entity>? Scope { get; set; }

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

    [Ignore, QueryableProperty]
    [PreserveOrder, NoRepeatValidator]
    public MList<KeyResultEntity> KeyResults { get; set; } = [];

    [PreserveOrder, NoRepeatValidator, Ignore, QueryableProperty]
    public MList<Lite<KeyResultEntity>> ParentKeyResults { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Title}");
}

[AutoInit]
public static class ObjectiveOperation
{
    public static readonly ExecuteSymbol<ObjectiveEntity> Save;
    public static readonly DeleteSymbol<ObjectiveEntity> Delete;
}

[EntityKind(EntityKind.Part, EntityData.Transactional)]
public class KeyResultEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]
    public Lite<ObjectiveEntity> Objective { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Title { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public decimal Weight { get; set; }

    public int Order { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    public DateOnly? TargetDate { get; set; }

    public decimal? BaseValue { get; set; }
    public decimal? TargetValue { get; set; }
    public decimal? CurrentValue { get; set; }

    [Format("p"), DecimalsValidator(4)]
    public decimal? Progress { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<ChildObjectiveEmbedded> ChildObjectives { get; set; } = [];

    public bool NewChildObjectiveAdded { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Title);
}


public class ChildObjectiveEmbedded : EmbeddedEntity
{
    public Lite<ObjectiveEntity> Objective { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public decimal? Weight { get; set; }
}

[AutoInit]
public static class ProcesStatusReportObjectivesOperation
{
    public static readonly ExecuteSymbol<ProjectStatusReportEntity> PublishToObjectives;
}

public class ProjectStatusKeyResultsMixin : MixinEntity
{
    ProjectStatusKeyResultsMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [PreserveOrder, NoRepeatValidator]
    public MList<KeyResultUpdateEmbedded> KeyResults { get; set; } = new MList<KeyResultUpdateEmbedded>();
}

public class KeyResultUpdateEmbedded : EmbeddedEntity
{
    public KeyResultEntity KeyResult { get; set; }

    [Format("p"), DecimalsValidator(4)]
    public decimal? Progress { get; set; }

    public decimal? CurrentValue { get; set; }

}
