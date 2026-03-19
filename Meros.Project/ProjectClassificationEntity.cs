namespace Meros.Project;

[EntityKind(EntityKind.Main, EntityData.Master)]
public class ProjectClassificationItemEntity : Entity
{
    [UniqueIndex, NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public int Number { get; set; }

    [StringLengthValidator(Max = 100), Translatable, XmlStringValidator]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true), Translatable, XmlStringValidator]
    public string Description { get; set; }

    [Ignore, QueryableProperty]
    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectClassificationAnswerEntity> Answers { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Number}. {Title}");
}

[AutoInit]
public static class ProjectClassificationItemOperation
{
    public static readonly ExecuteSymbol<ProjectClassificationItemEntity> Save;
    public static readonly DeleteSymbol<ProjectClassificationItemEntity> Delete;
}

[EntityKind(EntityKind.SharedPart, EntityData.Master)]
public class ProjectClassificationAnswerEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]    
    public Lite<ProjectClassificationItemEntity> ClassificationItem { get; set; }

    public int Score { get; set; }

    public int Order { get; set; }

    [StringLengthValidator(Max = 100), Translatable, XmlStringValidator]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true), Translatable, XmlStringValidator]
    public string Description { get; set; }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectClassificationEntity : Entity
{
    [UniqueIndex]
    public Lite<ProjectEntity> Project { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectClassificationAnswerEmbedded> Answers { get; set; } = [];

    public ProjectClassificationType Classification { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Project} {Classification}");
}

public class ProjectClassificationAnswerEmbedded : EmbeddedEntity
{
    public Lite<ProjectClassificationItemEntity> Question { get; set; }
    public Lite<ProjectClassificationAnswerEntity> Answer { get; set; }
    public int Score { get; set; }
}

[AutoInit]
public static class ProjectClassificationOperation
{
    public static readonly ExecuteSymbol<ProjectClassificationEntity> Save;
    public static readonly DeleteSymbol<ProjectClassificationEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class ProjectArtifactEntity : Entity
{
    public Lite<ProjectArtifactGroupEntity> ArtifactGroup { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Artifact { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<ProjectClassificationType> ClassificationTypes { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{ArtifactGroup} - {Artifact}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(ClassificationTypes) && ClassificationTypes.Count == 0)
            return ValidationMessage._0AreNotSet.NiceToString(pi.NiceName());

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class ProjectArtifactOperation
{
    public static readonly ExecuteSymbol<ProjectArtifactEntity> Save;
    public static readonly DeleteSymbol<ProjectArtifactEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master, IsLowPopulation = true)]
public class ProjectArtifactGroupEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProjectArtifactGroupOperation
{
    public static readonly ExecuteSymbol<ProjectArtifactGroupEntity> Save;
    public static readonly DeleteSymbol<ProjectArtifactGroupEntity> Delete;
}

public enum ProjectClassificationMessage
{
    [Description("Project Classification and Tailoring Wizard")]
    ProjectClassificationAndTailoringWizard,
    
    [Description("Welcome to the Project Classification & Tailoring Wizard. This guided process will help you determine the most suitable approach and controls for your project based on its specific characteristics. Please answer the following questions to receive a tailored recommendation that aligns with your project's complexity, risks, and goals.")]
    WelcomeToTheProjectClassificationAndTailoringWizard,
    
    PleaseSelectOneOfTheOptions,
    Start,
    
    [Description("Application Guidelines")]
    ApplicationGuideLines,

    [Description("Evaluate each factor independently and objectively")]
    EvaluateEachFactorIndependentlyAndObjectively,

    [Description("When uncertain, choose the higher score (precautionary principle)")]
    WhenUncertainChooseTheHigherScorePrecautionaryPrinciple,

    [Description("The total sum is a guideline - also consider qualitative factors")]
    TheTotalSumIsAGuidelineAlsoConsiderQualitativeFactors,

    [Description("Seek a second opinion for complex evaluations")]
    SeekASecondOpinionForComplexEvaluations,

    [Description("Document your evaluation basis for later traceability")]
    DocumentYourEvaluationBasisForLaterTraceability,
    Previous,
    Next,
    SaveResults,
    [Description("Project Artifacts for {0} Project Class are,")]
    ProjectArtifactsFor0ProjectClassAre
}

