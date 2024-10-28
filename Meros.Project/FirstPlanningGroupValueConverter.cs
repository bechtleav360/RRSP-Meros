using Meros.Project;
using Signum.Authorization;
using Signum.UserAssets;

namespace Meros.Project;

public class FirstPlanningGroupValueConverter : IFilterValueConverter
{
    static string FirstPlanningGroupKey = "[FirstPlanningGroup]";

    public static PlanningGroupEntity? GetPlanningGroupEntity()
    {
        return Database.Query<PlanningGroupEntity>().Where(a => a.Users.Contains(UserEntity.Current)).OrderBy(a => a.Id).FirstOrDefault();
    }

    public static Lite<PlanningGroupEntity>? GetPlanningGroupLite()
    {
        return Database.Query<PlanningGroupEntity>().Where(a => a.Users.Contains(UserEntity.Current)).OrderBy(a => a.Id).Select(a => a.ToLite()).FirstOrDefault();
    }

    public Result<string?>? TryGetExpression(object? value, Type targetType)
    {
        if (value is Lite<PlanningGroupEntity> lu && lu.Is(GetPlanningGroupLite()))
        {
            return new Result<string?>.Success(FirstPlanningGroupKey);
        }

        return null;
    }

    public Result<object?>? TryParseExpression(string? expression, Type targetType)
    {
        if (expression.HasText() && expression.StartsWith(FirstPlanningGroupKey))
        {
            string after = expression.Substring(FirstPlanningGroupKey.Length).Trim();

            string[] parts = after.SplitNoEmpty('.');

            if (parts.Length == 0)
                return new Result<object?>.Success(GetPlanningGroupLite());

            return SimpleMemberEvaluator.EvaluateExpression(GetPlanningGroupEntity(), parts);
        }

        return null;
    }

    public Result<Type>? IsValidExpression(string? expression, Type targetType, Type? currentEntityType)
    {
        if (expression.HasText() && expression.StartsWith(FirstPlanningGroupKey))
        {
            string after = expression.Substring(FirstPlanningGroupKey.Length).Trim();

            string[] parts = after.SplitNoEmpty('.');

            if (parts.Length == 0)
                return new Result<Type>.Success(typeof(Lite<PlanningGroupEntity>));

            return SimpleMemberEvaluator.CheckExpression(typeof(PlanningGroupEntity), parts);
        }

        return null;
    }
}
