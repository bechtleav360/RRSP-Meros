using Meros.Project;
using System.Collections.Frozen;

namespace Meros.Risk;
public static class RiskCategoryTableLogic
{
    [AutoExpressionField]
    public static bool IsUsed(this RiskCategoryTableEntity e) => As.Expression(() => !e.IsNew &&
        Database.Query<ProjectEntity>().Any(p => p.Mixin<ProjectRiskMixin>().RiskManagement!.RiskCategoryTable.Is(e)));

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> ProjectsAsRisk(this RiskCategoryTableEntity e) =>
        As.Expression(() => Database.Query<ProjectEntity>().Where(a => a.Mixin<ProjectRiskMixin>().RiskManagement!.RiskCategoryTable.Is(e)));
    
    [AutoExpressionField]
    public static IQueryable<ProjectEntity> ProjectsAsChance(this RiskCategoryTableEntity e) =>
        As.Expression(() => Database.Query<ProjectEntity>().Where(a => a.Mixin<ProjectRiskMixin>().RiskManagement!.ChanceCategoryTable.Is(e)));

    static ResetLazy<FrozenDictionary<Lite<RiskCategoryTableEntity>, RiskCategoryTableEntity>> RiskCategoryTableCache = null!;
    public static RiskCategoryTableEntity RetrieveFromCache(this Lite<RiskCategoryTableEntity> rct)
    {
        return RiskCategoryTableCache.Value.GetOrThrow(rct);
    }

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<RiskCategoryTableEntity>()
                .WithVirtualMList(e => e.Categories, c => c.Table)
                .WithExpressionTo(e => e.ProjectsAsRisk())
                .WithExpressionTo(e => e.ProjectsAsChance())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name
                });

            sb.Include<RiskCategoryEntity>()
                  .WithSave(RiskCategoryOperation.Save)
                  .WithDelete(RiskCategoryOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Color
                  });

            //Lite.RegisterLiteModelConstructor((RiskCategoryEntity e) => new RiskCategoryLiteModel { Name = e.Name, Color = e.Color});

            RiskCategoryTableCache = sb.GlobalLazy(
                () => Database.Query<RiskCategoryTableEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
                new InvalidateWith(typeof(RiskCategoryTableEntity)));

            RiskCategoryTableGraph.Register();
        }
    }

    public class RiskCategoryTableGraph : Graph<RiskCategoryTableEntity>
    {
        public static void Register()
        {
            new ConstructFrom<RiskCategoryTableEntity>(RiskCategoryTableOperation.Clone)
            {
                Construct = (e, _) => new RiskCategoryTableEntity
                {
                    Name = $"Copy of {e.Name}",
                    ImpactRanges = e.ImpactRanges.Select(i => new RiskRangeEmbedded { Name = i.Name, MinValue = i.MinValue, MaxValue = i.MaxValue }).ToMList(),
                    ProbabilityRanges = e.ProbabilityRanges.Select(i => new RiskRangeEmbedded { Name = i.Name, MinValue = i.MinValue, MaxValue = i.MaxValue }).ToMList(),
                    Categories = e.Categories.Select(c => new RiskCategoryEntity { Name = c.Name, Color = c.Color, Order = c.Order }).ToMList(),
                    Cells = e.Cells.Select(i => new RiskCellEmbedded { Impact = i.Impact, Probability = i.Probability, Category = i.Category }).ToMList(),
                },
            }.Register();

            new Execute(RiskCategoryTableOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                CanExecute = e => e.IsUsed() ? RiskCategoryTableMessage.ModifyingUsedRiskCategoryTableIsNotAllowed.NiceToString() : null,
                Execute = (e, _) =>
                {
                    using (OperationLogic.AllowSave<RiskCategoryEntity>())
                        e.Save();
                },
            }.Register();

            new Delete(RiskCategoryTableOperation.Delete)
            {
                CanDelete = e => e.IsUsed() ? RiskCategoryTableMessage.ModifyingUsedRiskCategoryTableIsNotAllowed.NiceToString() : null,
                Delete = (e, _) =>
                {
                    e.Delete();
                },
            }.Register();
        }
    }

    public static readonly Expression<Func<RiskCategoryTableEntity, decimal, decimal, Lite<RiskCategoryEntity>?>> GetRiskCategoryExpression = (rct, probability, impact) =>
        rct.Categories.SingleOrDefaultEx(mle => mle.Order == rct.Cells.SingleOrDefaultEx(c =>
            c.Probability == rct.MListElements(a => a.ProbabilityRanges).SingleOrDefaultEx(p => p.Element.MinValue <= probability && probability <= p.Element.MaxValue)!.RowOrder &&
            c.Impact == rct.MListElements(a => a.ImpactRanges).SingleOrDefaultEx(p => p.Element.MinValue <= impact && impact <= p.Element.MaxValue)!.RowOrder)!
        .Category)!.ToLite();

    [ExpressionField(nameof(GetRiskCategoryExpression))]
    public static Lite<RiskCategoryEntity>? GetRiskCategory(this RiskCategoryTableEntity rct, decimal probability, decimal impact)
    {
        var pi = rct.ProbabilityRanges.FindIndex(p => p.MinValue <= probability && probability <= p.MaxValue);
        var ii = rct.ImpactRanges.FindIndex(i => i.MinValue <= impact && impact <= i.MaxValue);

        var cell = rct.Cells.SingleOrDefaultEx(c => c.Probability == pi && c.Impact == ii);

        if (cell == null)
            return null;

        return rct.Categories[cell.Category].ToLite();
    }
}
