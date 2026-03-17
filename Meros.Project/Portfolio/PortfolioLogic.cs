using Meros.Project.Portfolio;
using Meros.Project.Program;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Dashboard;
using Signum.Map;
using Signum.Utilities.ExpressionTrees;
using Signum.Utilities.Reflection;
using System.Collections.Frozen;
using System.Linq.Expressions;

namespace Meros.Project.Portfolio;

public static class PortfolioLogic
{
    static Func<Lite<DashboardEntity>?> getDefaultDashboard = null!;
    public static Lite<DashboardEntity>? ConfiguredDefaultDashboard
    {
        get { return getDefaultDashboard(); }
    }

    [AutoExpressionField]
    public static Lite<DashboardEntity>? Dashboard(this PortfolioEntity entity) =>
        As.Expression(() => entity.DefaultDashboard != null ? entity.DefaultDashboard : ConfiguredDefaultDashboard);

    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> SubPortfolios(this PortfolioEntity p) =>
        As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.ParentPortfolio.Is(p)));

    [AutoExpressionField]
    public static IQueryable<ProgramEntity> Programs(this PortfolioEntity e) =>
        As.Expression(() => Database.Query<ProgramEntity>().Where(a => a.Portfolio.Is(e)));

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> AllProjects(this PortfolioEntity e) =>
        As.Expression(() => Database.Query<ProjectEntity>().Where(a => a.Parent().Is(e) || a.Parent()!.Parent().Is(e)));

    [AutoExpressionField]
    public static int ProjectsCount(this PortfolioEntity e) =>
        As.Expression(() => e.AllProjects().Count());

    [AutoExpressionField]
    public static int RunningProjectsCount(this PortfolioEntity e) =>
        As.Expression(() => e.AllProjects().Where(p => p.Phase == ProjectPhase.Executing).Count());

    [AutoExpressionField]
    public static int CompletedProjectsCount(this PortfolioEntity e) =>
        As.Expression(() => e.AllProjects().Where(p => p.Phase == ProjectPhase.Completed).Count());

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Projects(this IDomainEntity e) =>
        As.Expression(() => Database.Query<ProjectEntity>().Where(a => a.Mixin<ProjectPortfolioMixin>().ParentDomain.Is(e)));

    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> ActivePortfolios(this UserEntity e) =>
        As.Expression(() => e.Domains().Where(d => d is PortfolioEntity && d.State == DomainState.Active).Select(d => (PortfolioEntity)d));

    [AutoExpressionField]
    public static DomainLevel Level(this IDomainEntity entity) => 
        As.Expression(() => entity is ProjectEntity ? DomainLevel.Project : entity is ProgramEntity ? DomainLevel.Program : DomainLevel.Portfolio);

    static Expression<Func<IDomainEntity, IEnumerable<Lite<IDomainEntity>>>> ChildrenExpression = (p) =>
       Administrator.QueryDisableAssertAllowed<DomainParentEntity>().Where(a => a.Parent.Is(p)).Select(a => a.Child);
    [ExpressionField(nameof(ChildrenExpression))]
    public static IEnumerable<Lite<IDomainEntity>> Children(this IDomainEntity p) =>
        ChildrenCache.Value.TryGetC(p.ToLite()) ?? Enumerable.Empty<Lite<IDomainEntity>>();

    static Expression<Func<Lite<IDomainEntity>, IEnumerable<Lite<IDomainEntity>>>> ChildrenLiteExpression = (p) =>
       Administrator.QueryDisableAssertAllowed<DomainParentEntity>().Where(a => a.Parent.Is(p)).Select(a => a.Child);
    [ExpressionField(nameof(ChildrenLiteExpression))]
    public static IEnumerable<Lite<IDomainEntity>> Children(this Lite<IDomainEntity> p) =>
        ChildrenCache.Value.TryGetC(p) ?? Enumerable.Empty<Lite<IDomainEntity>>();

    static Expression<Func<IDomainEntity, Lite<IDomainEntity>?>> ParentExpression = (child) =>
        Administrator.QueryDisableAssertAllowed<DomainParentEntity>().SingleOrDefault(a => a.Child.Is(child))!.Parent;
    [ExpressionField(nameof(ParentExpression))]
    public static Lite<IDomainEntity>? Parent(this IDomainEntity child) => ParentCache.Value.TryGetC(child.ToLite());

    static Expression<Func<Lite<IDomainEntity>, Lite<IDomainEntity>?>> ParentLiteExpression = (child) =>
       Administrator.QueryDisableAssertAllowed<DomainParentEntity>().SingleOrDefault(a => a.Child.Is(child))!.Parent;
    [ExpressionField(nameof(ParentLiteExpression))]
    public static Lite<IDomainEntity>? Parent(this Lite<IDomainEntity> child) => ParentCache.Value.TryGetC(child);

    static Expression<Func<IDomainEntity, IEnumerable<Lite<IDomainEntity>>>> ReportingParentsExpression = (c) =>
       Administrator.QueryDisableAssertAllowed<DomainReportingParentEntity>().Where(a => a.Child.Is(c)).Select(a => a.Parent);
    [ExpressionField(nameof(ReportingParentsExpression))]
    public static IEnumerable<Lite<IDomainEntity>> ReportingParents(this IDomainEntity c) =>
        ReportingParentsCache.Value.TryGetC(c.ToLite()) ?? Enumerable.Empty<Lite<IDomainEntity>>();

    static Expression<Func<Lite<IDomainEntity>, IEnumerable<Lite<IDomainEntity>>>> ReportingParentsLiteExpression = (c) =>
       Administrator.QueryDisableAssertAllowed<DomainReportingParentEntity>().Where(a => a.Child.Is(c)).Select(a => a.Parent);
    [ExpressionField(nameof(ReportingParentsLiteExpression))]
    public static IEnumerable<Lite<IDomainEntity>> ReportingParents(this Lite<IDomainEntity> c) =>
        ReportingParentsCache.Value.TryGetC(c) ?? Enumerable.Empty<Lite<IDomainEntity>>();

    static ResetLazy<FrozenDictionary<Lite<IDomainEntity>, Lite<IDomainEntity>>> ParentCache = null!;
    static ResetLazy<FrozenDictionary<Lite<IDomainEntity>, FrozenSet<Lite<IDomainEntity>>>> ReportingParentsCache = null!;
    static ResetLazy<FrozenDictionary<Lite<IDomainEntity>, FrozenSet<Lite<IDomainEntity>>>> ChildrenCache = null!;


    public static void Start(SchemaBuilder sb, Func<Lite<DashboardEntity>?> getDefaultDashboardConfig)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        getDefaultDashboard = getDefaultDashboardConfig;

        MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(ProjectPortfolioMixin));


        new Graph<ProjectEntity, DomainState>.Execute(ProjectParentOperation.DetachFromParent)
        {
            FromStates = { DomainState.Active },
            ToStates = { DomainState.Active },
            Execute = (p, _) => 
            {
                p.Mixin<ProjectPortfolioMixin>().ParentDomain!.AssertAllowed(TypeAllowedBasic.Write, inUserInterface: true, null!);

                using (AuthLogic.Disable())
                {
                    p.Mixin<ProjectPortfolioMixin>().ParentDomain = null;

                    if (p.Manager != null)
                        p.CreateAlert(DomainAlert.YourDomainWasRemovedFromParentDomain, recipient: p.Manager, groupTarget: p.ToLite());
                }
            },
        }.Register();

        AlertLogic.RegisterAlertType(DomainAlert.YourDomainWasRemovedFromParentDomain, DomainAlertMessage.YourDomainWasRemovedFromParentDomain);

        sb.Include<PortfolioEntity>()
            .WithExpressionTo(p => p.Projects())
            .WithExpressionTo(p => p.Programs())
            .WithUniqueIndexMList(p => p.SteeringCommittee, sc => new { sc.Parent, sc.Element.Member })
            .WithUniqueIndexMList(p => p.SteeringCommittee, sc => new { sc.Parent, sc.Element.IsManager }, sc => sc.Element.IsManager)
            .WithUniqueIndexMList(p => p.SteeringCommittee, sc => new { sc.Parent, sc.Element.IsChair }, sc => sc.Element.IsChair)
            .WithLiteModel(p => new PortfolioLiteModel { Name = p.Name, Type = p.Type })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.Responsible,
                e.ParentPortfolio,
                e.StartYear,
                e.EndYear,
            });

        sb.Include<DomainParentEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Child,
                e.Parent,
            });

        RegisterEvents<ProjectEntity>(sb);
        RegisterEvents<ProgramEntity>(sb);
        RegisterEvents<PortfolioEntity>(sb);

        QueryLogic.Expressions.Register((IDomainEntity d) => d.Parent(), DomainRoleMessage.Parent).Do(e =>
        {
            e.ForceImplementations = Implementations.By(typeof(PortfolioEntity), typeof(ProgramEntity), typeof(ProjectEntity));
            e.ForceIsAllowed = () => null;
        });

        QueryLogic.Expressions.Register((IDomainEntity a) => a.AverageDailyRate);
        QueryLogic.Expressions.Register((IDomainEntity a) => a.Level());
        QueryLogic.Expressions.Register((IDomainEntity a) => a.State);
        QueryLogic.Expressions.Register((IDomainEntity d) => d.ReportingParents(), DomainRoleMessage.ReportingParents).Do(e =>
        {
            e.ForceImplementations = Implementations.By(typeof(PortfolioEntity), typeof(ProgramEntity), typeof(ProjectEntity));
            e.ForceIsAllowed = () => null;
        });

        QueryLogic.Expressions.Register((IDomainEntity d) => d.Children(), DomainRoleMessage.Children).Do(e =>
        {
            e.ForceImplementations = Implementations.By(typeof(PortfolioEntity), typeof(ProgramEntity), typeof(ProjectEntity));
            e.ForceIsAllowed = () => null;
        });

        QueryLogic.Expressions.Register((PortfolioEntity p) => p.AllProjects());
        QueryLogic.Expressions.Register((PortfolioEntity p) => p.ProjectsCount(), PortfolioMessage.ProjectsCount);
        QueryLogic.Expressions.Register((PortfolioEntity p) => p.RunningProjectsCount(), PortfolioMessage.RunningProjectsCount);        
        QueryLogic.Expressions.Register((PortfolioEntity p) => p.CompletedProjectsCount(), PortfolioMessage.CompletedProjectsCount);
        QueryLogic.Expressions.Register((PortfolioEntity p) => p.Dashboard()).ForceImplementations = Implementations.By(typeof(DashboardEntity));

        QueryLogic.Expressions.Register((UserEntity u) => u.ActivePortfolios(), PortfolioMessage.ActivePortfolios);

        ParentCache = sb.GlobalLazy(() => Database.Query<DomainParentEntity>().ToFrozenDictionaryEx(a => a.Child, a => a.Parent), new InvalidateWith(typeof(DomainParentEntity)));
        ChildrenCache = sb.GlobalLazy(() => ParentCache.Value.GroupBy(a=>a.Value, a=>a.Key).ToFrozenDictionaryEx(a => a.Key, a => a.ToFrozenSet()), new InvalidateWith(typeof(DomainParentEntity)));

        PortfolioCache = sb.GlobalLazy(() => Database.Query<PortfolioEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(PortfolioEntity)));           

        PortfolioGraph.Register();


        ProjectLogic.RegisterRetrieveFromCache((Lite<PortfolioEntity> p) => p.RetrieveFromCache());

        QueryLogic.Queries.Register(PortfolioQuery.Domains, () => DynamicQueryCore.Manual(async (request, descriptions, token) =>
        {
            var portfolios = Database.Query<PortfolioEntity>().Select(p => new DomainInfo
            {
                Entity = p.ToLite(),
                Parent = p.ParentPortfolio,
                Name = p.Name,                
                TypeNiceName = p.GetType().NiceName(),               
                StartDate = p.StartYear == null ? null : new DateOnly(p.StartYear.Value, 1, 1),
                EndDate = p.EndYear == null ? null : new DateOnly(p.EndYear.Value, 12, 31),
                Responsible = p.Responsible,
            }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token, forConcat: true);

            var programs = Database.Query<ProgramEntity>().Select(p => new DomainInfo
            {
                Entity = p.ToLite(),
                Parent = p.Portfolio,
                Name = p.Name,
                TypeNiceName = p.GetType().NiceName(),
                StartDate = p.PlannedStartDate,
                EndDate = p.PlannedEndDate,
                Responsible = p.Manager,
            }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token, forConcat: true);

            var projects = Database.Query<ProjectEntity>().Select(p => new DomainInfo
            {
                Entity = p.ToLite(),
                Parent = p.Mixin<ProjectPortfolioMixin>().ParentDomain,
                Name = p.Name,
                TypeNiceName = p.GetType().NiceName(),
                StartDate = p.PlannedStartDate,
                EndDate = p.PlannedEndDate,
                Responsible = p.Manager,
            }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token, forConcat: true);

            return (await portfolios).Concat(await projects).Concat(await programs)
                .OrderBy(request.Orders)
                .TryPaginate(request.Pagination);

        })
         .ColumnProperyRoutes(a => a.Parent,
        PropertyRoute.Construct((PortfolioEntity p) => p.ParentPortfolio),
        PropertyRoute.Construct((ProgramEntity prg) => prg.Portfolio),
        PropertyRoute.Construct((ProjectEntity prj) => prj.Mixin<ProjectPortfolioMixin>().ParentDomain))
          .ColumnProperyRoutes(a => a.Name,
        PropertyRoute.Construct((PortfolioEntity p) => p.Name),
        PropertyRoute.Construct((ProjectEntity prj) => prj.Name),
        PropertyRoute.Construct((ProgramEntity prg) => prg.Name))
         .ColumnProperyRoutes(a => a.StartDate,
        PropertyRoute.Construct((PortfolioEntity p) => p.StartYear),
        PropertyRoute.Construct((ProgramEntity prg) => prg.PlannedStartDate),
        PropertyRoute.Construct((ProjectEntity prj) => prj.PlannedStartDate))
         .ColumnDisplayName(a=>a.StartDate, PortfolioMessage.StartDate)
         .ColumnProperyRoutes(a => a.EndDate,
        PropertyRoute.Construct((PortfolioEntity p) => p.EndYear),
        PropertyRoute.Construct((ProgramEntity prg) => prg.PlannedEndDate),
        PropertyRoute.Construct((ProjectEntity prj) => prj.PlannedEndDate))
         .ColumnDisplayName(a => a.EndDate, PortfolioMessage.EndDate)
         .ColumnProperyRoutes(a => a.Responsible,
        PropertyRoute.Construct((PortfolioEntity p) => p.Responsible),
        PropertyRoute.Construct((ProjectEntity prj) => prj.Manager),
        PropertyRoute.Construct((ProgramEntity prg) => prg.Manager))
           , entityImplementations: Implementations.By(typeof(PortfolioEntity), typeof(ProjectEntity), typeof(ProgramEntity)));

        
        QueryLogic.Queries.Register(PortfolioQuery.DomainChildren, () => DynamicQueryCore.Manual(async (request, descriptions, token) =>
        {
            var filter = (FilterCondition?)request.Filters.Extract(f => f is FilterCondition fc && fc.Token.Key == "Parent" && fc.Operation == FilterOperation.EqualTo).SingleOrDefaultEx();

            if (filter == null)
                throw new UnauthorizedAccessException("Parent is not defined in Filters");
            var parent = filter.Value as Lite<IDomainEntity>;
            var portfolios = Database.Query<PortfolioEntity>().DisableQueryFilter().Where(p => p.ParentPortfolio.Is(parent)).Select(p => new DomainInfo
            {
                Entity = p.ToLite(),
                Parent = p.ParentPortfolio,
                Name = p.Name,
                TypeNiceName = p.GetType().NiceName(),
                StartDate = p.StartYear == null ? null : new DateOnly(p.StartYear.Value, 1, 1),
                EndDate = p.EndYear == null ? null : new DateOnly(p.EndYear.Value, 12, 31),
                Responsible = p.Responsible,
            }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token, forConcat: true);

            var programs = Database.Query<ProgramEntity>().DisableQueryFilter().Where(p => p.Portfolio.Is(parent)).Select(p => new DomainInfo
            {
                Entity = p.ToLite(),
                Parent = p.Portfolio,
                Name = p.Name,
                TypeNiceName = p.GetType().NiceName(),
                StartDate = p.PlannedStartDate,
                EndDate = p.PlannedEndDate,
                Responsible = p.Manager,
            }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token, forConcat: true);

            var projects = Database.Query<ProjectEntity>().DisableQueryFilter().Where(p => p.Mixin<ProjectPortfolioMixin>().ParentDomain.Is(parent)).Select(p => new DomainInfo
            {
                Entity = p.ToLite(),
                Parent = p.Mixin<ProjectPortfolioMixin>().ParentDomain,
                Name = p.Name,
                TypeNiceName = p.GetType().NiceName(),
                StartDate = p.PlannedStartDate,
                EndDate = p.PlannedEndDate,
                Responsible = p.Manager,
            }).ToDQueryable(descriptions).AllQueryOperationsAsync(request, token, forConcat: true);

            return (await portfolios).Concat(await projects).Concat(await programs)
                .OrderBy(request.Orders)
                .TryPaginate(request.Pagination);

        })
            .ColumnProperyRoutes(a => a.Parent,
        PropertyRoute.Construct((PortfolioEntity p) => p.ParentPortfolio),
        PropertyRoute.Construct((ProgramEntity prg) => prg.Portfolio),
        PropertyRoute.Construct((ProjectEntity prj) => prj.Mixin<ProjectPortfolioMixin>().ParentDomain))
            .ColumnProperyRoutes(a => a.Name,
        PropertyRoute.Construct((PortfolioEntity p) => p.Name),
        PropertyRoute.Construct((ProjectEntity prj) => prj.Name),
        PropertyRoute.Construct((ProgramEntity prg) => prg.Name))
            .ColumnProperyRoutes(a => a.StartDate,
        PropertyRoute.Construct((PortfolioEntity p) => p.StartYear),
        PropertyRoute.Construct((ProgramEntity prg) => prg.PlannedStartDate),
        PropertyRoute.Construct((ProjectEntity prj) => prj.PlannedStartDate))
            .ColumnDisplayName(a => a.StartDate, PortfolioMessage.StartDate)
            .ColumnProperyRoutes(a => a.EndDate,
        PropertyRoute.Construct((PortfolioEntity p) => p.EndYear),
        PropertyRoute.Construct((ProgramEntity prg) => prg.PlannedEndDate),
        PropertyRoute.Construct((ProjectEntity prj) => prj.PlannedEndDate))
            .ColumnDisplayName(a => a.EndDate, PortfolioMessage.EndDate)
            .ColumnProperyRoutes(a => a.Responsible,
        PropertyRoute.Construct((PortfolioEntity p) => p.Responsible),
        PropertyRoute.Construct((ProjectEntity prj) => prj.Manager),
        PropertyRoute.Construct((ProgramEntity prg) => prg.Manager))
            , entityImplementations: Implementations.By(typeof(PortfolioEntity), typeof(ProjectEntity), typeof(ProgramEntity)));
        
        sb.Include<DomainReportingParentEntity>()
              .WithSave(DomainReportingParentOperation.Save)
              .WithDelete(DomainReportingParentOperation.Delete)
              .WithUniqueIndex(drp => new { drp.Child, drp.Parent })
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Child,
                  e.Parent
              });

        ReportingParentsCache = sb.GlobalLazy(() => Database.Query<DomainReportingParentEntity>().GroupBy(a => a.Child, a => a.Parent).ToFrozenDictionaryEx(a => a.Key, a => a.ToFrozenSet()), new InvalidateWith(typeof(DomainReportingParentEntity)));

        DomainRoleLogic.RegisterModuleName(typeof(PortfolioLogic), () => typeof(PortfolioEntity).NicePluralName());

        DomainRoleLogic.RegisterDomain<PortfolioEntity>(p => p.ToLite(), compile: true, overridePr: PropertyRoute.Root(typeof(PortfolioEntity)));
        DomainRoleLogic.RegisterDomainByAutoParents<ProjectEntity>(prj => prj.ToLite(), compile: true);
        DomainRoleLogic.RegisterDomain<DomainReportingParentEntity>(ir => ir.Child, compile: true);
        DomainRoleLogic.RegisterDomainByParent<DomainReportingParentEntity>(ir => ir.Parent, compile: true);
    }

    private static void RegisterEvents<T>(SchemaBuilder sb) where T : Entity, IDomainEntity
    {
        sb.Schema.EntityEvents<T>().Saved += (dom, args) =>
        {
            if (!args.WasModified)
                return;

            var parent = 
                dom is ProjectEntity proj ? proj.Mixin<ProjectPortfolioMixin>().ParentDomain :
                dom is ProgramEntity pro ? pro.Portfolio :
                dom is PortfolioEntity por ? por.ParentPortfolio :
                throw new UnexpectedValueException(dom);

            using (AuthLogic.Disable())
            {
                if (args.WasNew)
                {
                    if (parent != null)
                        new DomainParentEntity
                        {
                            Child = dom.ToLite(),
                            Parent = parent
                        }.Save();
                }
                else
                {
                    var dbParent = Database.Query<DomainParentEntity>().SingleOrDefault(a => a.Child.Is(dom));

                    if (dbParent == null)
                    {
                        if (parent != null)
                            new DomainParentEntity
                            {
                                Child = dom.ToLite(),
                                Parent = parent
                            }.Save();
                    }
                    else
                    {
                        if (parent == null)
                            dbParent.Delete();

                        else if (!dbParent.Parent.Is(parent))
                        {
                            dbParent.Parent = parent;
                            dbParent.Save();
                        }
                    }
                }
            }
        };

        sb.Schema.EntityEvents<T>().PreUnsafeDelete += query =>
        {
            using (AuthLogic.Disable())
                Database.Query<DomainParentEntity>().Where(a => query.Contains((T)a.Child.Entity)).UnsafeDelete();
            return null;
        };

        sb.Schema.EntityEvents<T>().PreUnsafeInsert += (query, constructor, entity) => throw new NotSupportedException();
        sb.Schema.EntityEvents<T>().PreUnsafeUpdate += (update, entityQuery) =>
        {
            if (update.SetterExpressions.Any(a => a.PropertyExpression.Body is MemberExpression me && me.Member.Name is
                nameof(ProjectPortfolioMixin.ParentDomain) or
                nameof(ProgramEntity.Portfolio) or
                nameof(PortfolioEntity.ParentPortfolio)))
                throw new NotSupportedException("Not supported");

            return null;
        };
        sb.Schema.EntityEvents<T>().PreBulkInsert += isMlist => throw new NotSupportedException();
    }


    static ResetLazy<FrozenDictionary<Lite<PortfolioEntity>, PortfolioEntity>> PortfolioCache = null!;
    public static PortfolioEntity RetrieveFromCache(this Lite<PortfolioEntity> portfolio)
    {
        return PortfolioCache.Value.GetOrThrow(portfolio);
    }

}

public class PortfolioGraph : Graph<PortfolioEntity, DomainState>
{
    public static void Register()
    {
        GetState = e => e.State;

        new Execute(PortfolioOperation.Save)
        {
            FromStates = { DomainState.Active },
            ToStates = { DomainState.Active },
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => {
                if (e.IsNew)
                    e.State = DomainState.Active;
            },
        }.Register();

        new Execute(PortfolioOperation.Archive)
        {
            FromStates = { DomainState.Active },
            ToStates = { DomainState.Archived },
            Execute = (p, args) => {

                using (AuthLogic.Disable())
                {
                    if (p.Projects().Any(prj => prj.State == DomainState.Active))
                        throw new InvalidOperationException(ProgramMessage.CannotArchive0BecauseItHasActiveProjects.NiceToString(p));

                    if (p.Programs().Any(prg => prg.State == DomainState.Active))
                        throw new InvalidOperationException(PortfolioMessage.CannotArchive0BecauseItHasActivePrograms.NiceToString(p));
                }

                p.State = DomainState.Archived;
                p.Save();
            }
        }.Register();

        new Execute(PortfolioOperation.Reactivate)
        {
            FromStates = { DomainState.Archived },
            ToStates = { DomainState.Active },
            Execute = (p, args) => {
                p.State = DomainState.Active;
                p.Save();
            }
        }.Register();

        new Delete(PortfolioOperation.Delete)
        {
            FromStates = { DomainState.Active, DomainState.Archived },
            Delete = (e, _) =>
            {
                NotificationConfigLogic.DeleteAllConfigs(e.ToLite());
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
    public string TypeNiceName;
}


