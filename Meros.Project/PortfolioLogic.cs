using System.Collections.Frozen;

namespace Meros.Project;

public static class PortfolioLogic
{
    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> SubPortfolios(this PortfolioEntity p) =>
        As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.ParentPortfolio.Is(p)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(ProjectPortfolioMixin));
            MixinDeclarations.AssertDeclared(typeof(DomainRoleEntity), typeof(DomainRolePortfolioMixin));

            sb.Include<PortfolioEntity>()
                  .WithSave(PortfolioOperation.Save)
                  .WithDelete(PortfolioOperation.Delete)
                  .WithUniqueIndexMList(p => p.SteeringCommittee, sc => new { sc.Parent, sc.Element.Member})
                  .WithUniqueIndexMList(p => p.SteeringCommittee, sc => new { sc.Parent, sc.Element.IsManager }, sc => sc.Element.IsManager)
                  .WithUniqueIndexMList(p => p.SteeringCommittee, sc => new { sc.Parent, sc.Element.IsChair}, sc => sc.Element.IsChair)
                  .WithLiteModel(p => new PortfolioLiteModel { Name = p.Name, Type = p.Type })
                  .WithQuery(() => DynamicQueryCore.Auto(
                    from e in Database.Query<PortfolioEntity>()
                    select new
                    {
                        Entity = e,
                        e.Id,
                        e.Name,
                        e.Responsible,
                        e.ParentPortfolio,
                        e.StartYear,
                        e.EndYear,
                    }));
            PortfolioCache = sb.GlobalLazy(() => Database.Query<PortfolioEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(PortfolioEntity)));

            ProgramLogic.Start(sb);
        }
    }

    static ResetLazy<FrozenDictionary<Lite<PortfolioEntity>, PortfolioEntity>> PortfolioCache = null!;
    public static PortfolioEntity RetrieveFromCache(this Lite<PortfolioEntity> portfolio)
    {
        return PortfolioCache.Value.GetOrThrow(portfolio);
    }
}
