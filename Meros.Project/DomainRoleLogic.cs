using Meros.Project;
using Meros.Project.Portfolio;
using Meros.Project.Program;
using Signum.Alerts;
using Signum.API;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Entities.Reflection;
using Signum.Security;
using Signum.UserAssets;
using Signum.Utilities.Reflection;
using Signum.Word;
using System.Collections.Concurrent;
using System.Collections.Frozen;
using System.Linq.Expressions;
using System.Reflection.Metadata.Ecma335;
using static Signum.DynamicQuery.DynamicQueryContainer;

namespace Meros.Project;

public static class DomainRoleLogic
{
    static ResetLazy<FrozenDictionary<Lite<DomainRoleEntity>, DomainRoleEntity>> DomainRoleCache = null!;
    static ResetLazy<ConcurrentDictionary<Lite<UserEntity>, FrozenDictionary<Lite<IDomainEntity>, MemberEntity>>> MemberCache = null!;

    [AutoExpressionField]
    public static bool HasProjectWriteAccess(this DomainRoleEntity entity) =>
        As.Expression(() => entity.Level == DomainLevel.Project && entity.Types.Any(t => t.EntityType.Is(typeof(ProjectEntity).ToTypeEntity()) && t.AccessLevel >= AccessLevel.Write));

    [AutoExpressionField]
    public static bool HasProgramWriteAccess(this DomainRoleEntity entity) => 
        As.Expression(() => entity.Level == DomainLevel.Program && entity.Types.Any(t => t.EntityType.Is(typeof(ProgramEntity).ToTypeEntity()) && t.AccessLevel >= AccessLevel.Write));
    [AutoExpressionField]
    public static bool HasPortfolioWriteAccess(this DomainRoleEntity entity) =>
        As.Expression(() => entity.Level == DomainLevel.Portfolio && entity.Types.Any(t => t.EntityType.Is(typeof(PortfolioEntity).ToTypeEntity()) && t.AccessLevel >= AccessLevel.Write));

    [AutoExpressionField]
    public static IQueryable<IDomainEntity> Domains(this UserEntity u) =>
        As.Expression(() => Database.Query<MemberEntity>().Where(dm => dm.User.Is(u.ToLite()) && !dm.Deleted).Select(a => a.Domain.Entity));

    [AutoExpressionField]
    public static IQueryable<MemberEntity> Members(this Lite<UserEntity> u) =>
        As.Expression(() => Database.Query<MemberEntity>().Where(dm => dm.User.Is(u) && !dm.Deleted));

    [AutoExpressionField]
    public static IQueryable<Lite<UserEntity>> Users(this IDomainEntity domain) =>
        As.Expression(() => Database.Query<MemberEntity>().Where(pm => pm.Domain.Is(domain.ToLite()) && !pm.Deleted).Select(a => a.User));

    internal static Expression<Func<IDomainEntity, MemberEntity?>> MyMemberExpression = (IDomainEntity domain) =>
        domain.Members().SingleOrDefaultEx(a => a.User.Is(UserEntity.Current) && !a.Deleted);
    [ExpressionField(nameof(MyMemberExpression))]
    public static MemberEntity? MyMember(this IDomainEntity domain)
    {
        return domain.ToLite().GetMyMember();
    }

    [AutoExpressionField]
    public static IQueryable<MemberEntity> Members(this IDomainEntity domain) =>
        As.Expression(() => Database.Query<MemberEntity>().Where(pm => pm.Domain.Is(domain.ToLite())));

    [AutoExpressionField]
    public static IQueryable<MemberEntity> Members(this UserEntity u) =>
        As.Expression(() => Database.Query<MemberEntity>().Where(dm => dm.User.Is(u.ToLite()) && !dm.Deleted));

    [AutoExpressionField]
    public static IQueryable<UserEntity> InvolvedUsers(this IDomainEntity proj) =>
        As.Expression(() => Database.Query<MemberEntity>().Where(pm => pm.Domain.Is(proj.ToLite()) && !pm.Deleted && pm.OnlyForAccess == false).Select(a => a.User.Entity));


    [AutoExpressionField]
    public static Lite<UserEntity>? ManagerOrResponsible(this IDomainEntity domain) => As.Expression(() => 
    domain is ProjectEntity ? ((ProjectEntity)domain).Manager : 
    domain is ProgramEntity ? ((ProgramEntity)domain).Manager : 
    domain is PortfolioEntity? ((PortfolioEntity)domain).Responsible :
    null);

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<DomainRoleEntity>()
            .WithUniqueIndexMList(r => r.Types, mle => new { mle.Parent, mle.Element.EntityType })  
            .WithUniqueIndex(r => new { r.Level, r.Name, r.OnlyFor })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.Level,
                e.MinimumUserRole,
                e.OnlyFor,
            });
        DomainRoleGraph.Register();

        QueryLogic.Expressions.Register((DomainRoleEntity dr) => dr.HasProjectWriteAccess());
        QueryLogic.Expressions.Register((DomainRoleEntity dr) => dr.HasProgramWriteAccess());
        QueryLogic.Expressions.Register((DomainRoleEntity dr) => dr.HasPortfolioWriteAccess());

        UserAssetsImporter.Register<DomainRoleEntity>("DomainRole", d =>
        {
            if (UserEntity.Current == null)
                d.Save();
            else
                d.Execute(DomainRoleOperation.Save);
        });

        sb.Include<MemberEntity>()
            .WithExpressionFrom((IDomainEntity domain) => domain.Members())
            .WithExpressionFrom((UserEntity u) => u.Members())
            .WithExpressionFrom((Lite<UserEntity> u) => u.Members())
            .WithUniqueIndex(m => new { m.User, m.Domain })
            .WithUniqueIndex(m => new { m.Domain, m.Abbreviation })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.User,
                e.Domain,
                e.Role,
                e.Abbreviation,
                e.Position,
                e.Company,
                e.Deleted,
            });
        MemberGraph.Register();
        
        QueryLogic.Expressions.Register((IDomainEntity p) => p.InvolvedUsers(), ProjectMessage.InvolvedUsers);


        sb.Include<ExternalMemberEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.FirstName,
                e.LastName,
                e.Abbreviation,
                e.Email,
                e.Position,
                e.Company,
                e.Deleted,
                e.Domain,
            });
        ExternalMemberGraph.Register();

        sb.Include<MemberPositionEntity>()
            .WithSave(MemberPositionOperation.Save)
            .WithDelete(MemberPositionOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.Level
            });

        sb.Include<CompanyEntity>()
            .WithSave(CompanyOperation.Save)
            .WithDelete(CompanyOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name
            });

        sb.Schema.EntityEvents<TypeEntity>().PreDeleteSqlSync += DomainRoleLogic_PreDeleteSqlSync; ;

        DomainRoleCache = sb.GlobalLazy(() => Database.Query<DomainRoleEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(DomainRoleEntity)));
        MemberCache = sb.GlobalLazy(() => new ConcurrentDictionary<Lite<UserEntity>, FrozenDictionary<Lite<IDomainEntity>, MemberEntity>>(),
            new InvalidateWith(typeof(MemberEntity)) { UseBaseImplementation = true });

        QueryLogic.Expressions.Register((UserEntity u) => u.Domains(), DomainRoleMessage.Domains);
        QueryLogic.Expressions.Register((IDomainEntity domain) => domain.Users(), DomainRoleMessage.Users);
        QueryLogic.Expressions.Register((IDomainEntity domain) => domain.MyMember(), DomainRoleMessage.MyDomainMember);
        QueryLogic.Expressions.Register((IDomainEntity domain) => domain.ManagerOrResponsible(), DomainRoleMessage.ManagerOrResponsible)
            .ForceImplementations = Implementations.By(typeof(UserEntity));

        ReflectionServer.AllowedDomains.Add(typeof(PortfolioEntity), query => GetAllowedDomains(query, typeof(PortfolioEntity)));
        ReflectionServer.AllowedDomains.Add(typeof(ProgramEntity), query => GetAllowedDomains(query, typeof(ProgramEntity)));
        ReflectionServer.AllowedDomains.Add(typeof(ProjectEntity), query => GetAllowedDomains(query, typeof(ProjectEntity)));

        Dictionary<Lite<Entity>, DomainAccess>? GetAllowedDomains(Type entityType, Type domainType)
        {
            var dqc = domainQueryContext.TryGetC(entityType);
            if (dqc == null)
                return null;

            if (!dqc.Implementations.Types.Contains(domainType) && 
                !(dqc.WithParents && (domainType == typeof(ProgramEntity) || domainType == typeof(PortfolioEntity))))
                return null;

            var ta = TypeAuthLogic.GetAllowed(entityType);
            if (ta.MinUI() > TypeAllowedBasic.None || !ta.ConditionRules.Any(a => a.TypeConditions.Any(tc => tc.Key.Before(".") == nameof(DomainCondition))))
                return null;

            return (from m in UserEntity.Current.GetMembers()
                    where !m.Value.Deleted && m.Key.EntityType == domainType
                    let role = m.Value.Role.RetrieveFromCache()
                    let allowed = dqc.IsAllowed(role)
                    where allowed > TypeAllowedBasic.None
                    select KeyValuePair.Create((Lite<Entity>)m.Key, allowed == TypeAllowedBasic.Read ? DomainAccess.Read : DomainAccess.Write))
                   .ToDictionary();
        };

        RegisterDomain<MemberEntity>(m => m.Domain, compile: true);
        RegisterDomain<ExternalMemberEntity>(em => em.Domain);
    }

    private static Signum.Engine.Sync.SqlPreCommand? DomainRoleLogic_PreDeleteSqlSync(TypeEntity arg)
    {
        return Administrator.UnsafeDeletePreCommandMList((DomainRoleEntity dr) => dr.Types, Database.MListQuery((DomainRoleEntity e) => e.Types).Where(mle => mle.Element.EntityType.Is(arg)));
    }

    public static MemberEntity? GetMyMember(this Lite<IDomainEntity> domain)
    {
        FrozenDictionary<Lite<IDomainEntity>, MemberEntity> dic = GetMembers(UserEntity.Current);

        return dic.TryGetC(domain);
    }

    public static FrozenDictionary<Lite<IDomainEntity>, MemberEntity> GetMembers(this Lite<UserEntity> user)
    {
        return MemberCache.Value.GetOrAdd(user, user =>
        {
            using (ExecutionMode.Global())
            {
                return Database.Query<MemberEntity>().Where(pm => pm.User.Is(user) && !pm.Deleted).ToFrozenDictionaryEx(pm => pm.Domain);
            }
        });
    }

    public static DomainRoleEntity RetrieveFromCache(this Lite<DomainRoleEntity> role)
    {
        return DomainRoleCache.Value.GetOrThrow(role);
    }

    public static void RegisterDomainCondition<T>(TypeConditionSymbol typeCondition, Expression<Func<T, Lite<IDomainEntity>>> getDomain, 
         bool compile, Func<T, Lite<IDomainEntity>>? getDomainFunc, Type? copyAccessFromType, AccessLevel accessLevel)
    where T : Entity
    {
        if (compile || getDomainFunc != null)
        {
            var compiledDomain = getDomainFunc ?? getDomain.Compile();

            TypeConditionLogic.Register<T>(typeCondition,
                e => (AccessLevel?)getDomain.Evaluate(e).Entity.MyMember()!.Role!.Entity.GetAccessLevel(copyAccessFromType ?? typeof(T)) == accessLevel,
                e =>
                {
                    var member = compiledDomain(e)?.GetMyMember();
                    if (member == null)
                        return false;

                    return member.Role.RetrieveFromCache().GetAccessLevel(typeof(T)) == accessLevel;
                });
        }
        else
            TypeConditionLogic.Register<T>(typeCondition,
                e => (AccessLevel?)getDomain.Evaluate(e).Entity.MyMember()!.Role!.Entity.GetAccessLevel(copyAccessFromType ?? typeof(T)) == accessLevel);
    }

    public static void RegisterDomainsCondition<T>(TypeConditionSymbol typeCondition, Expression<Func<T, IEnumerable<Lite<IDomainEntity>>>> getDomains, 
        bool compile, Func<T, IEnumerable<Lite<IDomainEntity>>>? getDomainFunc, AccessLevel accessLevel)
        where T : Entity
    {
        if (compile || getDomainFunc != null)
        {
            var compiledDomains = getDomainFunc ?? getDomains.Compile();

            TypeConditionLogic.Register<T>(typeCondition,
                e => getDomains.Evaluate(e).Any(d => (AccessLevel?)d.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T)) == accessLevel),
                e =>
                {
                    var members = compiledDomains(e).Select(a => a.GetMyMember()).NotNull().ToList();

                    return members.Any(m => m.Role!.RetrieveFromCache().GetAccessLevel(typeof(T)) == accessLevel);
                });
        }
        else
            TypeConditionLogic.Register<T>(typeCondition, e => getDomains.Evaluate(e).Any(d => (AccessLevel?)d.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T)) == accessLevel));
    }

    public static void RegisterDomainByParent<T>(Expression<Func<T, Lite<IDomainEntity>>> getParent, bool compile)
        where T : Entity
    {
        if (compile)
        {
            var compiledParent = getParent.Compile();

            TypeConditionLogic.Register<T>(DomainCondition.ByParentDomain,
                e => ((AccessLevel?)getParent.Evaluate(e).Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T))) != null,
                e =>
                {
                    var member = compiledParent(e)?.GetMyMember();
                    return member != null && member.Role!.RetrieveFromCache().GetAccessLevel(typeof(T)) != null;
                });
        }
        else
        {
            TypeConditionLogic.Register<T>(DomainCondition.ByParentDomain, e => ((AccessLevel?)getParent.Evaluate(e).Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T))) != null);
        }

        domainQueryContext.GetOrThrow(typeof(T)).WithParents = true;
    }

    public static void RegisterDomainByAutoParents<T>(Expression<Func<T, Lite<IDomainEntity>>> getDomain, bool compile)
        where T : Entity
    {

        if (compile)
        {
            var compiledDomain = getDomain.Compile();

            TypeConditionLogic.Register<T>(DomainCondition.ByParentDomain,
                e => ((AccessLevel?)getDomain.Evaluate(e).Entity.Parent()!.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T))) != null ||
                    getDomain.Evaluate(e).Entity.ReportingParents().Any(rp => ((AccessLevel?)rp!.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T))) != null),
                e =>
                {
                    var domain = compiledDomain(e);
                    List<MemberEntity?> members = [
                         domain.Parent()?.GetMyMember(),
                         ..domain.ReportingParents().Select(a=>a.GetMyMember())
                    ];

                    return members.NotNull().Any(m => m.Role!.RetrieveFromCache().GetAccessLevel(typeof(T)) != null);
                });
        }
        else
        {
            TypeConditionLogic.Register<T>(DomainCondition.ByParentDomain,
                e => ((AccessLevel?)getDomain.Evaluate(e).Entity.Parent()!.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T))) != null ||
                    getDomain.Evaluate(e).Entity.ReportingParents().Any(rp => ((AccessLevel?)rp!.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T))) != null));
        }

        domainQueryContext.GetOrThrow(typeof(T)).WithParents = true;
    }

    public static void RegisterDomainByParentAndParentOfParent<T>(Expression<Func<T, Lite<IDomainEntity>>> getDomain, bool compile,
        Func<T, Lite<IDomainEntity>>? getDomainFunc) where T : Entity
    {

        if (compile || getDomainFunc != null)
        {
            var compiledDomain = getDomainFunc ?? getDomain.Compile();

            TypeConditionLogic.Register<T>(DomainCondition.ByParentDomain,
                e => ((AccessLevel?)getDomain.Evaluate(e).Entity.Parent()!.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T))) != null ||
                    ((AccessLevel?)getDomain.Evaluate(e).Entity.Parent()!.Entity.Parent()!.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T))) != null,
                e =>
                {
                    var domain = compiledDomain(e);
                    List<MemberEntity?> members = [
                         domain.Parent()?.GetMyMember(),
                         domain.Parent()?.Parent()?.GetMyMember()                         
                    ];

                    return members.NotNull().Any(m => m.Role!.RetrieveFromCache().GetAccessLevel(typeof(T)) != null);
                });
        }
        else
        {
            TypeConditionLogic.Register<T>(DomainCondition.ByParentDomain,
                e => ((AccessLevel?)getDomain.Evaluate(e).Entity.Parent()!.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T))) != null ||
                    ((AccessLevel?)getDomain.Evaluate(e).Entity.Parent()!.Entity.Parent()!.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T))) != null);
        }

        domainQueryContext.GetOrThrow(typeof(T)).WithParents = true;
    }

    public static void RegisterDomainByChildren<T>(Expression<Func<T, Lite<IDomainEntity>>> getDomain, bool compile) where T : Entity
    {

        if (compile)
        {
            var compiledDomain = getDomain.Compile();

            TypeConditionLogic.Register<T>(DomainCondition.ByChildrenDomain,
                e => getDomain.Evaluate(e).Children().Any(c => (AccessLevel?)c.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T)) != null),
                e =>
                {
                    var children = compiledDomain(e).Children();
                    if (children.Count() == 0)
                        return false;
                    return children.Any(c => c.GetMyMember() != null && c.GetMyMember()!.Role!.RetrieveFromCache().GetAccessLevel(typeof(T)) != null);
                });
        }
        else
        {
            TypeConditionLogic.Register<T>(DomainCondition.ByChildrenDomain,
                e => getDomain.Evaluate(e).Children().Any(c => (AccessLevel?)c.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T)) != null));
        }
    }

    public static void RegisterDomainDomainsCondition<T>(TypeConditionSymbol typeCondition,
        Expression<Func<T, Lite<IDomainEntity>>> getDomain,
        Expression<Func<T, IEnumerable<Lite<IDomainEntity>>>> getDomains,
        AccessLevel accesLevel)
       where T : Entity
    {
        TypeConditionLogic.Register<T>(typeCondition, e =>
        (AccessLevel?)getDomain.Evaluate(e).Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T)) == accesLevel ||
        getDomains.Evaluate(e).Any(d => (AccessLevel?)d.Entity.MyMember()!.Role!.Entity.GetAccessLevel(typeof(T)) == accesLevel));
    }

    public static void RegisterDomainQueryContext<T>(PropertyRoute prDomain, Type? copyAccessFromType = null) where T : Entity
    {
        domainQueryContext.Add(typeof(T), new DomainQueryContext
        {
            CopyAccessFromType = copyAccessFromType,
            IsAllowed = dr =>
            {
                var ta = TypeAuthLogic.GetAllowed(typeof(T));
                if (ta.MinUI() > TypeAllowedBasic.None)
                    return ta.MinUI(); /*For user GetAllowedDomainQueriesForOwner*///throw new InvalidOperationException("Should not be called");

                var al = dr.GetAccessLevel(copyAccessFromType ?? typeof(T));

                if (al == null)
                    return TypeAllowedBasic.None;

                var tc = al switch
                {
                    AccessLevel.Admin => DomainCondition.Domain_Admin,
                    AccessLevel.Write => DomainCondition.Domain_Write,
                    AccessLevel.Read => DomainCondition.Domain_Read,
                     _ => throw new UnexpectedValueException(al)
                };

                var cond = ta.ConditionRules.FirstOrDefault(a => a.TypeConditions.Contains(tc));
                if (cond.TypeConditions == null)
                    return TypeAllowedBasic.None;

                return cond.Allowed.GetUI();
            },
            PropertyRouteDomain = prDomain,
            Implementations =
                prDomain.PropertyRouteType == PropertyRouteType.Root ? Implementations.By(prDomain.RootType) :
                prDomain.PropertyRouteType == PropertyRouteType.FieldOrProperty && prDomain.Type.IsMList() ? prDomain.Add("Item").GetImplementations() :
                prDomain.GetImplementations()

        });
    }


    public static Dictionary<Type, List<AccessLevel>> GetAccessLevels(Lite<RoleEntity> role, DomainLevel level)
    {
        var type = level switch
        {
            DomainLevel.Portfolio => typeof(PortfolioEntity),
            DomainLevel.Program => typeof(ProgramEntity),
            DomainLevel.Project => typeof(ProjectEntity),
            _ => throw new UnexpectedValueException(level)
        };


        var parentResult = (from dqc in domainQueryContext
                            where dqc.Value.WithParents && level is DomainLevel.Program or DomainLevel.Portfolio
                            select dqc.Key).ToDictionary(t => t, t =>
                            {
                                var allowed = TypeAuthLogic.GetAllowed(role, t);

                                return allowed.ConditionRules
                                .Select(a => a.TypeConditions.Only())
                                .NotNull()
                                .Select(c =>
                                    c.Is(DomainCondition.ByParentDomain) ? AccessLevel.Read :
                                        (AccessLevel?)null
                                ).NotNull().ToList();
                            });

        var directResult = (from dqc in domainQueryContext
                            where dqc.Value.Implementations.Types.Contains(type)
                            where dqc.Value.CopyAccessFromType == null
                            select dqc.Key).ToDictionary(t => t, t =>
                            {
                                var allowed = TypeAuthLogic.GetAllowed(role, t);

                                return allowed.ConditionRules
                                .Select(a => a.TypeConditions.Only())
                                .NotNull()
                                .Select(c =>
                                    c.Is(DomainCondition.Domain_Read) ? AccessLevel.Read :
                                    c.Is(DomainCondition.Domain_Write) ? AccessLevel.Write :
                                    c.Is(DomainCondition.Domain_Admin) ? AccessLevel.Admin :
                                        (AccessLevel?)null
                                ).NotNull().ToList();

                            });

        return directResult.OuterJoinDictionaryCC(parentResult, (t, listA, listB) => listA.EmptyIfNull().Concat(listB.EmptyIfNull()).Distinct().ToList());
    }

    class DomainQueryContext
    {
        public Implementations Implementations;
        public Func<DomainRoleEntity, TypeAllowedBasic> IsAllowed;
        public PropertyRoute PropertyRouteDomain;
        public Type? CopyAccessFromType;

        public bool WithParents;
    }

    public static HashSet<Type> DomainQueriesForOwner = new HashSet<Type>();

    static Dictionary<Type, DomainQueryContext> domainQueryContext = new Dictionary<Type, DomainQueryContext>();

    public static Dictionary<string, Func<string>> NamespaceNiceToString = new Dictionary<string, Func<string>>();
    
    public static void RegisterModuleName(Type type, Func<string> niceName)
    {
        NamespaceNiceToString.Add(type.Namespace!, niceName);
    }

    public static void RegisterDomain<T>(Expression<Func<T, Lite<IDomainEntity>>> getDomain, bool compile = false, PropertyRoute? overridePr = null,
        Func<T, Lite<IDomainEntity>>? getDomainFunc = null, Type? copyAccessFromType = null)
        where T : Entity
    {
        RegisterDomainCondition<T>(DomainCondition.Domain_Read, getDomain, compile, getDomainFunc, copyAccessFromType, AccessLevel.Read);
        RegisterDomainCondition<T>(DomainCondition.Domain_Write, getDomain, compile, getDomainFunc, copyAccessFromType, AccessLevel.Write);
        RegisterDomainCondition<T>(DomainCondition.Domain_Admin, getDomain, compile, getDomainFunc, copyAccessFromType, AccessLevel.Admin);

        var pr = overridePr ?? PropertyRoute.Construct(getDomain);
        RegisterDomainQueryContext<T>(pr, copyAccessFromType);
    }

    public static void RegisterDomains<T>(Expression<Func<T, IEnumerable<Lite<IDomainEntity>>>> getDomains, 
        bool compile = false, PropertyRoute? overridePr = null,
        Func<T, IEnumerable<Lite<IDomainEntity>>>? getDomainsFunc = null)
    where T : Entity
    {
        RegisterDomainsCondition<T>(DomainCondition.Domain_Read, getDomains, compile, getDomainsFunc, AccessLevel.Read);
        RegisterDomainsCondition<T>(DomainCondition.Domain_Write, getDomains, compile, getDomainsFunc, AccessLevel.Write);
        RegisterDomainsCondition<T>(DomainCondition.Domain_Admin, getDomains, compile, getDomainsFunc, AccessLevel.Admin);

        var pr = overridePr ?? PropertyRoute.Construct(getDomains);
        RegisterDomainQueryContext<T>(pr);
    }

    public static void RegisterDomainDomains<T>(
        Expression<Func<T, Lite<IDomainEntity>>> getDomain,
        Expression<Func<T, IEnumerable<Lite<IDomainEntity>>>> getDomains, PropertyRoute pr)
        where T : Entity
    {
        RegisterDomainDomainsCondition<T>(DomainCondition.Domain_Read, getDomain, getDomains, AccessLevel.Read);
        RegisterDomainDomainsCondition<T>(DomainCondition.Domain_Write, getDomain, getDomains, AccessLevel.Write);
        RegisterDomainDomainsCondition<T>(DomainCondition.Domain_Admin, getDomain, getDomains, AccessLevel.Admin);

        RegisterDomainQueryContext<T>(pr);
    }

    public static HashSet<Lite<QueryEntity>> GetAllowedDomainQueriesForOwner()
    {
        var members = GetMembers(UserEntity.Current);

        return DomainQueriesForOwner.Where(a =>
        {
            var allowed = TypeAuthLogic.GetAllowed(a);
            if (allowed.MinUI() >= TypeAllowedBasic.None) //Super user 
                return true; 
           
            var isAllowed = domainQueryContext[a].IsAllowed;
            return members.Any(m => isAllowed(m.Value.Role.RetrieveFromCache()) > TypeAllowedBasic.None);
        })
        .Select(a => QueryLogic.GetQueryEntity(a).ToLite())
        .ToHashSet();
    }

    public static bool IsAlloweDomainQuery(Lite<QueryEntity> query)
    {
        var key = query.RetrieveFromCache().Key;
        var type = TypeLogic.GetType(key);

        var allowed = TypeAuthLogic.GetAllowed(type);
        if (allowed.MinUI() >= TypeAllowedBasic.None) //Super user 
            return true;

        var members = GetMembers(UserEntity.Current);

        var isAllowed = domainQueryContext[type].IsAllowed;
        return members.Any(m => isAllowed(m.Value.Role.RetrieveFromCache()) > TypeAllowedBasic.None);
    }
}

public class DomainRoleGraph : Graph<DomainRoleEntity>
{
    public static void Register()
    {
        new Execute(DomainRoleOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => 
            {                 
                var types = DomainRoleLogic.GetAccessLevels(e.MinimumUserRole, e.Level);
                e.Types.RemoveAll(dr => !types.Keys.Contains(dr.EntityType.ToType()) || types[dr.EntityType.ToType()]?.Count == 0);
                e.Types.ForEach(dr =>
                {
                    var access = types[dr.EntityType.ToType()];
                    if (!access.Contains(dr.AccessLevel))
                        dr.AccessLevel = access.Last();
                });
            },
        }.Register();

        new Delete(DomainRoleOperation.Delete)
        {
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}

public class MemberGraph : Graph<MemberEntity>
{
    public static void Register()
    {
        new Execute(MemberOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (pm, _) =>
            {
                if (pm.IsNew)
                {
                    if(pm.Domain is Lite<ProjectEntity>)
                    {
                        if (!pm.User.Is(UserEntity.Current))
                            pm.Domain.CreateAlert(ProjectAlert.AddedAsMemberOfProject, recipient: pm.User);
                        foreach (var u in ((Lite<ProjectEntity>)pm.Domain).UsersToNotify().Except(new[] { pm.User }))
                        {
                            pm.Domain.CreateAlert(ProjectAlert.NewProjectMember, textArguments: new[] { pm.User.ToString() }, recipient: u);
                        }
                    }
                }
            },
        }.Register();

        new ConstructFrom<MemberEntity>(MemberOperation.CopyToAnotherProject)
        {
            Construct = (pm, args) =>
            {
                var project = args.GetArg<Lite<ProjectEntity>>();

                return new MemberEntity
                {
                    Domain = project,
                    User = pm.User,
                    Abbreviation = pm.Abbreviation,
                    Role = pm.Role,
                    Company = pm.Company,
                    Position = pm.Position,
                }.Save();
            },
        }.Register();

        new Delete(MemberOperation.Delete)
        {
            Delete = (pm, _) =>
            {
                if (!pm.User.Is(UserEntity.Current))
                    ((Lite<Entity>)pm.Domain).CreateAlert(ProjectAlert.RemovedAsMemberOfProject, recipient: pm.User);

                if (pm.Domain is Lite<ProjectEntity>)
                    foreach (var u in ((Lite<ProjectEntity>)pm.Domain).UsersToNotify().Except(new[] { pm.User }))
                    {
                        ((Lite<ProjectEntity>)pm.Domain).CreateAlert(ProjectAlert.ProjectMemberRemoved, textArguments: new[] { pm.User.ToString() }, recipient: u);
                    }

                pm.Delete();
            },
        }.Register();
    }
}

public class ExternalMemberGraph : Graph<ExternalMemberEntity>
{
    public static void Register()
    {
        new Execute(ExternalProjectMemberOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (pm, _) =>
            {
            },
        }.Register();

        new ConstructFrom<ExternalMemberEntity>(ExternalProjectMemberOperation.CopyToAnotherProject)
        {
            Construct = (pm, args) =>
            {
                var project = args.GetArg<Lite<ProjectEntity>>();

                return new ExternalMemberEntity
                {
                    Domain = project,
                    FirstName = pm.FirstName,
                    LastName = pm.LastName,
                    Abbreviation = pm.Abbreviation,
                    Company = pm.Company,
                    Position = pm.Position,
                    Email = pm.Email,
                    ImplicitlyAddedAsParticipant = pm.ImplicitlyAddedAsParticipant,
                    Deleted = pm.Deleted
                }.Save();
            },
        }.Register();

        new Delete(ExternalProjectMemberOperation.Delete)
        {
            Delete = (pm, _) =>
            {
                pm.Delete();
            },
        }.Register();
    }
}
