using Meros.Project;
using Microsoft.SqlServer.Types;
using Signum.Authorization;
using Signum.Files;
using Signum.Word;

namespace Meros.Planning.PSC;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectChangeRequestEntity : Entity, IProjectScope
{
    public Lite<ProjectEntity> Project { get; set; }

    public Lite<ProjectChangeRequestEntity>? Parent { get; set; }

    Lite<IProjectScope>? IProjectScope.Parent => Parent;

    [InTypeScript(false)]
    public SqlHierarchyId Route { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? RouteId { get; set; }

    public DateOnly RequestDate { get; set; } = Clock.Now.ToDateOnly();

    public ChangeRequestPriority Priority { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Summary { get; set; }

    [PreserveOrder, NoRepeatValidator]
    [DefaultFileType(nameof(ChangeRequestFileType.Attachment), nameof(ChangeRequestFileType))]
    public MList<FilePathEmbedded> Attachments { get; set; } = [];

    public ChangeRequestStatus Status { get; set; }

    [Unit("PD")]
    public EstimationSizeEntity? CostEstimate { get; set; }

    [Unit("PD")]
    public decimal? ExactCost { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? AffectedComponentsOrSystems { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? AffectedThirdPartySystems { get; set; }

    public DateOnly? PlannedReleaseDate { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? ImplementationRisks { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? NonImplementationRisks { get; set; }

    [DefaultFileType(nameof(ChangeRequestFileType.ReportFile), nameof(ChangeRequestFileType))]
    public FilePathEmbedded? GeneratedFile { get; set; }

    [AutoExpressionField]
    public string UniqID => As.Expression(() => $"CR.{RouteId}");

    [AutoExpressionField]
    public string Cost => As.Expression(() =>  ExactCost.HasValue && ExactCost.Value > 0 ? ExactCost.Value.ToString() : CostEstimate != null ? CostEstimate.ToString() : "0");

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{RouteId} {Title}");
}

[AutoInit]
public static class ProjectChangeRequestOperation
{
    public static readonly ConstructSymbol<ProjectChangeRequestEntity>.Simple Create;
    public static readonly ExecuteSymbol<ProjectChangeRequestEntity> Save;
    public static readonly ExecuteSymbol<ProjectChangeRequestEntity> CreateSibling;
    public static readonly ExecuteSymbol<ProjectChangeRequestEntity> Move;
    public static readonly ExecuteSymbol<ProjectChangeRequestEntity> Generate;
    public static readonly DeleteSymbol<ProjectChangeRequestEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectChangeRequestTemplateEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Project { get; set; }

    public Lite<WordTemplateEntity> Template { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Project}");
}

[AutoInit]
public static class ProjectChangeRequestTemplateOperation
{
    public static readonly ExecuteSymbol<ProjectChangeRequestTemplateEntity> Save;
    public static readonly DeleteSymbol<ProjectChangeRequestTemplateEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectChangeRequestCommentEntity : Entity
{
    public Lite<ProjectChangeRequestEntity> ChangeRequest { get; set; }

    public Lite<UserEntity> User { get; private set; } = UserEntity.Current;

    public DateTime Date { get; private set; } = Clock.Now;

    [StringLengthValidator(MultiLine = true)]
    public string Comment { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{ChangeRequest} - {User} - {Date.ToShortDateString()}");
}

[AutoInit]
public static class ProjectChangeRequestCommentOperation
{
    public static readonly ExecuteSymbol<ProjectChangeRequestCommentEntity> Save;
    public static readonly DeleteSymbol<ProjectChangeRequestCommentEntity> Delete;
}


public enum ChangeRequestStatus
{
    Draft,
    HandedOverToCustomer,
    Accepted,
    Declined
}

public enum ChangeRequestPriority
{
    Low,
    Medium,
    High
}

[AutoInit]
public static class ChangeRequestFileType
{
    public static readonly FileTypeSymbol ReportFile;
    public static readonly FileTypeSymbol Attachment;
}

public enum ChangeRequestMessage
{
    ChangeRequestTemplateNotFound,
    Generate,
    PD,
    Comments
}
