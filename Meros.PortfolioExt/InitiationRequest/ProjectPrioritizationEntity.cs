using Meros.Project;

namespace Meros.PortfolioExt.InitiationRequest;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectPrioritizationEntity : Entity
{
    public Lite<PortfolioEntity> Portfolio { get; set; }
    
    public PrioritizationState State { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<InitiationRequestEntity>> Projects { get; set; } = [];

    [StringLengthValidator(MultiLine = true)]
    public string? Comment { get; set; }

    public bool HasChanges { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? DeclineComment { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{typeof(ProjectPrioritizationEntity).NiceName()} - {Portfolio}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Comment) && Comment.IsNullOrEmpty() && HasChanges)
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());

        if (pi.Name == nameof(DeclineComment) && DeclineComment.IsNullOrEmpty() && State == PrioritizationState.Declined)
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());

        return base.PropertyValidation(pi);
    }

    protected override bool IsPropertyReadonly(PropertyInfo pi)
    {
        if (pi.Name == nameof(State))
            return true;

        if (State is PrioritizationState.Approved or PrioritizationState.Declined)
            return true;

        return base.IsPropertyReadonly(pi);
    }
}

[AutoInit]
public static class ProjectPrioritizationOperation
{    
    public static readonly ConstructSymbol<ProjectPrioritizationEntity>.From<PortfolioEntity> PrioritzeProjects;
    public static readonly ExecuteSymbol<ProjectPrioritizationEntity> Save;
    public static readonly ExecuteSymbol<ProjectPrioritizationEntity> Approve;
    public static readonly ExecuteSymbol<ProjectPrioritizationEntity> Decline;
    public static readonly DeleteSymbol<ProjectPrioritizationEntity> Delete;
}

public enum PrioritizationState
{
    Created,
    Approved,
    Declined
}

public enum PrioritizationMessage
{
    PleaseProvideTheReasonForDecliningThePrioritization
}
