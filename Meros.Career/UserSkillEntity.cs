using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Files;

namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class UserSkillEntity : Entity
{
    public Lite<UserEntity> User { get; set; }

    public SkillEntity Skill { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 1), Description("Skill Level (from Talent)")]
    public int? SkillLevelFromTalent { get; set; }

    public bool TalentAnswered { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 1), Description("Skill Level (from Principal)")]
    public int? SkillLevelFromPrincipal { get; set; }

    public bool PrincipalAnswered { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 1), Description("Skill Level")]
    public int? SkillLevel { get; set; }

    [AutoExpressionField]
    public bool IsConflict => As.Expression(() => TalentAnswered && PrincipalAnswered && LinqHints.DistinctNull(SkillLevelFromTalent, SkillLevelFromPrincipal));

    [NumberIsValidator(ComparisonType.GreaterThanOrEqualTo, 1), Description("New Skill Level")]
    public int? NewSkillLevel { get; set; }

    [Description("Intereset (from Talent)")]
    public SkillInterest? InterestFromTalent { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() =>
    UserEntity.Current == null || !PropertyAuthLogic.IsAllowedFor(this, a => a.SkillLevel, PropertyAllowed.Read, FilterQueryArgs.FromFilter<UserSkillEntity>(null!)) ? $"{Skill} - {User}" :
    $"{Skill} - {User}: {SkillLevel}");

    static readonly PropertyRoute PrSkillLevel = PropertyRoute.Construct((UserSkillEntity us) => us.SkillLevel);

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(SkillLevelFromPrincipal) && SkillLevelFromPrincipal != null)
            return SkillLevelEmbedded.ValidationLevel(SkillLevelFromPrincipal.Value, Skill, pi);

        if (pi.Name == nameof(SkillLevelFromTalent) && SkillLevelFromTalent != null)
            return SkillLevelEmbedded.ValidationLevel(SkillLevelFromTalent.Value, Skill, pi);

        if (pi.Name == nameof(SkillLevel) && SkillLevel != null)
            return SkillLevelEmbedded.ValidationLevel(SkillLevel.Value, Skill, pi);

        return base.PropertyValidation(pi);
    }
}


[AutoInit]
public static class UserSkillOperation
{
    public static readonly ExecuteSymbol<UserSkillEntity> Save;
    public static readonly ExecuteSymbol<UserSkillEntity> CopyTalent;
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
    public MList<SkillLevelEmbedded> SkillLevel { get; set; } = new MList<SkillLevelEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class CourseTypeOperation
{
    public static readonly ExecuteSymbol<CourseTypeEntity> Save;
    public static readonly DeleteSymbol<CourseTypeEntity> Delete;
}

