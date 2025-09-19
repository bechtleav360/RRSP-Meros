using Signum.Authorization;
using System.Collections.Frozen;

namespace Meros.Project;

public static class PortfolioLogic
{
    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> SubPortfolios(this PortfolioEntity p) =>
        As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.ParentPortfolio.Is(p)));


    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Projects(this ProgramEntity e) =>
        As.Expression(() => Database.Query<ProjectEntity>().Where(a => a.Mixin<ProjectPortfolioMixin>().Program.Is(e)));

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

            sb.Include<ProgramEntity>()
                .WithExpressionTo(p => p.Projects())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Portfolio
                });
            ProgramCache = sb.GlobalLazy(() => Database.Query<ProgramEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(ProgramEntity)));
            ProgramGraph.Register();

            ProjectLogic.RegisterRetrieveFromCache((Lite<ProgramEntity> p) => p.RetrieveFromCache());
            ProjectLogic.RegisterRetrieveFromCache((Lite<PortfolioEntity> p) => p.RetrieveFromCache());

            RegisterGetParent((Lite<ProjectEntity> p) =>
            {
                var project = p.RetrieveFromCache();
                return project.Mixin<ProjectPortfolioMixin>().Program ?? (Lite<IDomainEntity>?)project.Mixin<ProjectPortfolioMixin>().Portfolio;
            });

            RegisterGetParent((Lite<ProgramEntity> p) => p.RetrieveFromCache().Portfolio);
            RegisterGetParent((Lite<PortfolioEntity> p) => p.RetrieveFromCache().ParentPortfolio);
        }
    }

    static ResetLazy<FrozenDictionary<Lite<PortfolioEntity>, PortfolioEntity>> PortfolioCache = null!;
    public static PortfolioEntity RetrieveFromCache(this Lite<PortfolioEntity> portfolio)
    {
        return PortfolioCache.Value.GetOrThrow(portfolio);
    }

    static ResetLazy<FrozenDictionary<Lite<ProgramEntity>, ProgramEntity>> ProgramCache = null!;
    public static ProgramEntity RetrieveFromCache(this Lite<ProgramEntity> program)
    {
        return ProgramCache.Value.GetOrThrow(program);
    }

    static Dictionary<Type, Func<Lite<IDomainEntity>, Lite<IDomainEntity>?>> GetParentDictionary = [];
    public static void RegisterGetParent<T>(Func<Lite<T>, Lite<IDomainEntity>?> getParent)
        where T : Entity, IDomainEntity
    {
        GetParentDictionary.Add(typeof(T), (Lite<IDomainEntity> e) => getParent((Lite<T>)e));
    }
    public static Lite<IDomainEntity>? GetParent(this Lite<IDomainEntity> domain)
    {
        return GetParentDictionary.GetOrThrow(domain.EntityType)(domain);
    }

}

public class ProgramGraph : Graph<ProgramEntity>
{
    public static void Register()
    {
        new Execute(ProgramOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) =>
            {
            },
        }.Register();

        new Delete(ProgramOperation.Delete)
        {
            Delete = (e, _) =>
            {
                e.Delete();
            },
        }.Register();
    }
}
