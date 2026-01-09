using Meros.Project;
using Meros.Tasks;
using Signum.Authorization;
using Signum.Authorization.Rules;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PortfolioExt.LessonsLearned;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
[Description("Lessons Learned"), PluralDescription("Lessons Learned")]
public class LessonsLearnedEntity : Entity
{
    [NotNullValidator(Disabled =true)]
    public Lite<UserEntity> CreatedBy { get; internal set; }
    
    public Lite<IDomainEntity> Domain { get; set; }

    public LessonsLearnedType Type { get; set; }

    public LessonsLearnedVisibility Visibility { get; set; }

    [StringLengthValidator(Max = 200)]
    public string Title { get; set; }
    
    [StringLengthValidator(MultiLine =true)]
    public string Description { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Resolution { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Title);
}

[AutoInit]
public static class LessonsLearnedOperation
{
    public static readonly ConstructSymbol<TaskEntity>.From<LessonsLearnedEntity> CreateTaskFromLessonLearned;
    public static readonly ExecuteSymbol<LessonsLearnedEntity> Save;
    public static readonly DeleteSymbol<LessonsLearnedEntity> Delete;
}

public enum LessonsLearnedType
{
    Problem,
    BestPractice,
    Suggestion
}

public enum LessonsLearnedVisibility
{
    ForMe,
    ForEveryOne
}

[AutoInit]
public static class LessonsLearnedCondition
{
    public static TypeConditionSymbol EveryOne;
    public static TypeConditionSymbol Private;
    public static TypeConditionSymbol OnlyMe;
}
