using Signum.Authorization;
using System.Collections.Frozen;

namespace Meros.Project;

public static class PortfolioLogic
{
    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> SubPortfolios(this PortfolioEntity p) =>
        As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.ParentPortfolio.Is(p)));


    [AutoExpressionField]
    public static IQueryable<ProgramEntity> Programs(this PortfolioEntity e) =>
        As.Expression(() => Database.Query<ProgramEntity>().Where(a => a.Portfolio.Is(e)));

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Projects(this PortfolioEntity e) =>
        As.Expression(() => Database.Query<ProjectEntity>().Where(a => a.Mixin<ProjectPortfolioMixin>().Portfolio.Is(e)));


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
                  .WithExpressionTo(p => p.Projects())
                  .WithExpressionTo(p => p.Programs())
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

            QueryLogic.Queries.Register(PortfolioQuery.Domains, () => DynamicQueryCore.Manual(async (request, descriptions, token) =>
            {
                var portfolios = Database.Query<PortfolioEntity>().Select(p => new DomainInfo
                {
                    Entity = (Lite<IDomainEntity>)p.ToLite(),
                    Parent = p.ParentPortfolio,
                    Name = p.Name,
                   
                    StartDate = p.StartYear == null ? null : new DateOnly(p.StartYear.Value, 1, 1),
                    EndDate = p.EndYear == null ? null : new DateOnly(p.EndYear.Value, 12, 31),
                    Responsible = p.Responsible,
                }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token);

                var programs = Database.Query<ProgramEntity>().Select(p => new DomainInfo
                {
                    Entity = (Lite<IDomainEntity>)p.ToLite(),
                    Parent = p.Portfolio,
                    Name = p.Name,
                    StartDate = p.Projects().Min(a => a.PlannedStartDate),
                    EndDate = p.Projects().Max(a => a.PlannedStartDate),
                    Responsible = p.Manager,
                }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token);

                var projects = Database.Query<ProjectEntity>().Select(p => new DomainInfo
                {
                    Entity = (Lite<IDomainEntity>)p.ToLite(),
                    Parent = p.Mixin<ProjectPortfolioMixin>().Program ?? (Lite<IDomainEntity>)p.Mixin<ProjectPortfolioMixin>().Portfolio!,
                    Name = p.Name,
                    StartDate = p.PlannedStartDate,
                    EndDate = p.PlannedEndDate,
                    Responsible = p.Manager,
                }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token);

                return (await portfolios).Concat(await projects).Concat(await programs)
                    .OrderBy(request.Orders)
                    .TryPaginate(request.Pagination);

            })
     .ColumnProperyRoutes(a => a.Parent,
         PropertyRoute.Construct((PortfolioEntity comp) => comp.ParentPortfolio),
         PropertyRoute.Construct((ProgramEntity pro) => pro.Portfolio),
         PropertyRoute.Construct((ProjectEntity prg) => prg.Mixin<ProjectPortfolioMixin>().Program),
         PropertyRoute.Construct((ProjectEntity prg) => prg.Mixin<ProjectPortfolioMixin>().Portfolio))
      .ColumnProperyRoutes(a => a.Name,
         PropertyRoute.Construct((PortfolioEntity comp) => comp.Name),
         PropertyRoute.Construct((ProjectEntity prj) => prj.Name),
         PropertyRoute.Construct((ProgramEntity prg) => prg.Name))
     .ColumnProperyRoutes(a => a.StartDate,
         PropertyRoute.Construct((PortfolioEntity p) => p.StartYear),
         PropertyRoute.Construct((ProjectEntity prj) => prj.PlannedStartDate))
     .ColumnDisplayName(a=>a.StartDate, PortfolioMessage.StartDate)
     .ColumnProperyRoutes(a => a.EndDate,
         PropertyRoute.Construct((PortfolioEntity p) => p.EndYear),
         PropertyRoute.Construct((ProjectEntity prj) => prj.PlannedEndDate))
     .ColumnDisplayName(a => a.EndDate, PortfolioMessage.EndDate)
     .ColumnProperyRoutes(a => a.Responsible,
         PropertyRoute.Construct((PortfolioEntity p) => p.Responsible),
         PropertyRoute.Construct((ProjectEntity prj) => prj.Manager),
         PropertyRoute.Construct((ProgramEntity prj) => prj.Manager))
       , entityImplementations: Implementations.By(typeof(PortfolioEntity), typeof(ProjectEntity), typeof(ProgramEntity)));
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

public class DomainInfo
{
    public Lite<IDomainEntity> Entity;
    public Lite<IDomainEntity>? Parent;
    public string Name;
    public DateOnly? StartDate;
    public DateOnly? EndDate;
    public Lite<UserEntity>? Responsible;
}


