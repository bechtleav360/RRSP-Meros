namespace Meros.Project;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectClassificationItemEntity : Entity
{
    [UniqueIndex, NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public int Number { get; set; }

    [StringLengthValidator(Max = 100), Translatable]
    public string Title { get; set; }

    [StringLengthValidator(MultiLine = true), Translatable]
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

[EntityKind(EntityKind.SharedPart, EntityData.Transactional)]
public class ProjectClassificationAnswerEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled = true)]    
    public Lite<ProjectClassificationItemEntity> ClassificationItem { get; set; }

    public int Score { get; set; }

    public int Order { get; set; }

    [StringLengthValidator(Max = 100), Translatable]
    public string Title { get; set; }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ProjectClassificationEntity : Entity
{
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

public enum ProjectClassificationType
{
    Small,
    Medium,
    Large
}

public enum ProjectClassificationMessage
{
    PleaseSelectOneOfTheOptions
}
