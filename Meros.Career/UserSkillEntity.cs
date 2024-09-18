using Signum.Authorization;
using Signum.Files;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class UserSkillEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public SkillEntity Skill { get; set; }

    [NumberBetweenValidator(0.5, 7), Description("Skill Degree (from Principal)")]
    public decimal? SkillDegreeFromPrincipal { get; set; }

    [NumberBetweenValidator(0.5, 7), Description("Skill Degree (from Talent)")]
    public decimal? SkillDegreeFromTalent { get; set; }

    [NumberBetweenValidator(0.5, 7), Description("Skill Degree")]
    public decimal? SkillDegree { get; set; }

    [AutoExpressionField]
    public bool IsConflict => As.Expression(() => SkillDegreeFromTalent != SkillDegreeFromPrincipal);

    [NumberBetweenValidator(0.5, 7), Description("New Skill Degree")]
    public decimal? NewSkillDegree { get; set; }

    [Description("Intereset (from Talent)")]
    public SkillInterest? InterestFromTalent { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Skill} - {User}: {SkillDegree}");

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(SkillDegreeFromPrincipal) && SkillDegreeFromPrincipal != null)
            return SkillDegreeEmbedded.ValidationLevel(SkillDegreeFromPrincipal.Value, Skill, pi);

        if (pi.Name == nameof(SkillDegreeFromTalent) && SkillDegreeFromTalent != null)
            return SkillDegreeEmbedded.ValidationLevel(SkillDegreeFromTalent.Value, Skill, pi);

        if (pi.Name == nameof(SkillDegree) && SkillDegree != null)
            return SkillDegreeEmbedded.ValidationLevel(SkillDegree.Value, Skill, pi);

        return base.PropertyValidation(pi);
    }
}


[AutoInit]
public static class UserSkillOperation
{
    public static readonly ExecuteSymbol<UserSkillEntity> Save;
    public static readonly DeleteSymbol<UserSkillEntity> Delete;
}



[EntityKind(EntityKind.String, EntityData.Master)]
public class CourseTypeEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [Unit("Hrs")]
    public decimal? Duration { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillDegreeEmbedded> SkillDegree { get; set; } = new MList<SkillDegreeEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class CourseTypeOperation
{
    public static readonly ExecuteSymbol<CourseTypeEntity> Save;
    public static readonly DeleteSymbol<CourseTypeEntity> Delete;
}

