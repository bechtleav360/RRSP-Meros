using Signum.Alerts;
using Signum.API;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Entities.Reflection;
using Signum.Security;
using Signum.Utilities.Reflection;
using Signum.Word;
using System.Collections.Concurrent;
using System.Collections.Frozen;
using System.Linq.Expressions;

namespace Meros.Project;

public static class DomainRoleLogic
{
    static ResetLazy<FrozenDictionary<Lite<DomainRoleEntity>, DomainRoleEntity>> DomainRoleCache = null!;
    static ResetLazy<ConcurrentDictionary<Lite<UserEntity>, FrozenDictionary<Lite<IDomainEntity>, MemberEntity>>> MemberCache = null!;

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
            .WithSave(DomainRoleOperation.Save)
            .WithDelete(DomainRoleOperation.Delete)
            .WithUniqueIndex(r => new { r.Level, r.Name, r.OnlyFor })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.Level,
                e.MinumumUserRole,
                e.OnlyFor,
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

        sb.Include<ProjectPositionEntity>()
            .WithSave(ProjectPositionOperation.Save)
            .WithDelete(ProjectPositionOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name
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

        //QueryLogic.Expressions.Register((IDomainMember dm) => dm.Company);
        //QueryLogic.Expressions.Register((IDomainMember dm) => dm.Abbreviation);

        DomainRoleCache = sb.GlobalLazy(() => Database.Query<DomainRoleEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(DomainRoleEntity)));
        MemberCache = sb.GlobalLazy(() => new ConcurrentDictionary<Lite<UserEntity>, FrozenDictionary<Lite<IDomainEntity>, MemberEntity>>(),
            new InvalidateWith(typeof(MemberEntity)) { UseBaseImplementation = true });

        QueryLogic.Expressions.Register((UserEntity u) => u.Domains(), DomainRoleMessage.Domains);
        QueryLogic.Expressions.Register((IDomainEntity domain) => domain.Users(), DomainRoleMessage.Users);
        QueryLogic.Expressions.Register((IDomainEntity domain) => domain.MyMember(), DomainRoleMessage.MyDomainMember);
        QueryLogic.Expressions.Register((IDomainEntity domain) => domain.ManagerOrResponsible(), DomainRoleMessage.ManagerOrResponsible)
            .ForceImplementations = Implementations.By(typeof(UserEntity));

        ReflectionServer.AllowedDomains.Add(typeof(PortfolioEntity), typeEntity => GetAllowedContext(typeEntity, typeof(PortfolioEntity)));
        ReflectionServer.AllowedDomains.Add(typeof(ProgramEntity), typeEntity => GetAllowedContext(typeEntity, typeof(ProgramEntity)));
        ReflectionServer.AllowedDomains.Add(typeof(ProjectEntity), typeEntity => GetAllowedContext(typeEntity, typeof(ProjectEntity)));

        Dictionary<Lite<Entity>, DomainAccess>? GetAllowedContext(Type typeEntity, Type domainType)
        {
            var dqc = domainQueryContext.TryGetC(typeEntity);
            if (dqc == null)
                return null;

            if (!dqc.Implementations.Types.Contains(domainType))
                return null;

            var ta = TypeAuthLogic.GetAllowed(typeEntity);
            if (ta.MinUI() > TypeAllowedBasic.None || !ta.ConditionRules.Any(a => a.TypeConditions.Any(tc => tc.Key.Before(".") == nameof(DomainCondition))))
                return null;

            return (from kvp in UserEntity.Current.GetMembers()
                    where kvp.Key.EntityType == domainType && dqc.IsAllowed(kvp.Value.Role!.RetrieveFromCache())
                    select KeyValuePair.Create((Lite<Entity>)kvp.Key, DomainAccess.Read))
                    .ToDictionary();
        };

        DomainRoleLogic.RegisterDomain<MemberEntity>(m => m.Domain, dr => dr.Member, compile: true);
        DomainRoleLogic.RegisterDomain<ExternalMemberEntity>(em => em.Domain, dr => dr.Member);
        DomainRoleLogic.RegisterDomains<UserEntity>(u => u.Domains().Select(p => p.ToLite()), dr => dr.Project, overridePr: PropertyRoute.Construct((MemberEntity p) => p.Domain), getDomainsFunc: u => u.ToLite().GetMembers().Select(a => a.Value.Domain));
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

    public static void RegisterDomainCondition<T>(TypeConditionSymbol typeCondition, Expression<Func<T, Lite<IDomainEntity>>> getDomain, Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel, bool compile, Func<T, Lite<IDomainEntity>>? getDomainFunc, AccessLevel accessLevel)
    where T : Entity
    {
        if (compile || getDomainFunc != null)
        {
            var compiledAccessLevel = getAccessLevel.Compile();
            var compiledDomain = getDomainFunc ?? getDomain.Compile();

            TypeConditionLogic.Register<T>(typeCondition,
                e => /*getDomain.Evaluate(e).Entity.MyMember() != null &&*/
                    (AccessLevel?)getAccessLevel.Evaluate(getDomain.Evaluate(e).Entity.MyMember()!.Role!.Entity) == accessLevel,
                e =>
                {
                    var member = compiledDomain(e)?.GetMyMember();
                    if (member == null)
                        return false;

                    return compiledAccessLevel(member.Role!.RetrieveFromCache()) == accessLevel;
                });
        }
        else
            TypeConditionLogic.Register<T>(typeCondition,
                e => /*getDomain.Evaluate(e).Entity.MyMember() != null &&*/
                    (AccessLevel?)getAccessLevel.Evaluate(getDomain.Evaluate(e).Entity.MyMember()!.Role!.Entity) == accessLevel);
    }

    public static void RegisterDomainsCondition<T>(TypeConditionSymbol typeCondition, Expression<Func<T, IEnumerable<Lite<IDomainEntity>>>> getDomains, Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel, bool compile, Func<T, IEnumerable<Lite<IDomainEntity>>>? getDomainFunc, AccessLevel accessLevel)
        where T : Entity
    {
        if (compile || getDomainFunc != null)
        {
            var compiledAccessLevel = getAccessLevel.Compile();
            var compiledDomains = getDomainFunc ?? getDomains.Compile();

            TypeConditionLogic.Register<T>(typeCondition,
                e => getDomains.Evaluate(e).Any(d => (AccessLevel?)getAccessLevel.Evaluate(d.Entity.MyMember()!.Role!.Entity) == accessLevel),
                 e =>
                 {
                     var members = compiledDomains(e).Select(a => a.GetMyMember()).NotNull().ToList();

                     return members.Any(m => compiledAccessLevel(m.Role!.RetrieveFromCache()) == accessLevel);
                 });
        }
        else
            TypeConditionLogic.Register<T>(typeCondition, e => getDomains.Evaluate(e).Any(d => (AccessLevel?)getAccessLevel.Evaluate(d.Entity.MyMember()!.Role!.Entity) == accessLevel));
    }

    public static void RegisterDomainByParent<T>(
        Expression<Func<T, Lite<IDomainEntity>>> getParent,
        Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel,
        bool compile)
        where T : Entity
    {
        if (compile)
        {
            var compiledAccessLevel = getAccessLevel.Compile();
            var compiledParent = getParent.Compile();

            TypeConditionLogic.Register<T>(DomainCondition.ByParentDomain,
                e => ((AccessLevel?)getAccessLevel.Evaluate(getParent.Evaluate(e).Entity.MyMember()!.Role!.Entity)) > AccessLevel.None,
                e =>
                {
                    var member = compiledParent(e).GetMyMember();
                    return member != null && compiledAccessLevel(member.Role!.RetrieveFromCache()) != AccessLevel.None;
                });
        }
        else
        {
            TypeConditionLogic.Register<T>(DomainCondition.ByParentDomain, e => ((AccessLevel?)getAccessLevel.Evaluate(getParent.Evaluate(e).Entity.MyMember()!.Role!.Entity)) > AccessLevel.None);
        }
    }

    public static void RegisterDomainByAutoParents<T>(
        Expression<Func<T, Lite<IDomainEntity>>> getDomain,
        Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel,
        bool compile)
        where T : Entity
    {

        if (compile)
        {
            var compiledAccessLevel = getAccessLevel.Compile();
            var compiledDomain = getDomain.Compile();

            TypeConditionLogic.Register<T>(DomainCondition.ByParentDomain,
                e => ((AccessLevel?)getAccessLevel.Evaluate(getDomain.Evaluate(e).Entity.Parent()!.Entity.MyMember()!.Role!.Entity)) > AccessLevel.None ||
                    getDomain.Evaluate(e).Entity.ReportingParents().Any(rp => ((AccessLevel?)getAccessLevel.Evaluate(rp!.Entity.MyMember()!.Role!.Entity)) > AccessLevel.None),
                e =>
                {
                    var domain = compiledDomain(e);
                    List<MemberEntity?> members = [
                         domain.Parent()?.GetMyMember(),
                         ..domain.ReportingParents().Select(a=>a.GetMyMember())
                    ];

                    return members.NotNull().Any(m => compiledAccessLevel(m.Role!.RetrieveFromCache()) != AccessLevel.None);
                });
        }
        else
        {
            TypeConditionLogic.Register<T>(DomainCondition.ByParentDomain,
                e => ((AccessLevel?)getAccessLevel.Evaluate(getDomain.Evaluate(e).Entity.Parent()!.Entity.MyMember()!.Role!.Entity)) > AccessLevel.None ||
                    getDomain.Evaluate(e).Entity.ReportingParents().Any(rp => ((AccessLevel?)getAccessLevel.Evaluate(rp!.Entity.MyMember()!.Role!.Entity)) > AccessLevel.None));
        }
    }

    public static void RegisterDomainByParentAndParentOfParent<T>(
    Expression<Func<T, Lite<IDomainEntity>>> getDomain,
    Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel,
    bool compile,
    Func<T, Lite<IDomainEntity>>? getDomainFunc)
    where T : Entity
    {

        if (compile || getDomainFunc != null)
        {
            var compiledAccessLevel = getAccessLevel.Compile();
            var compiledDomain = getDomainFunc ?? getDomain.Compile();

            TypeConditionLogic.Register<T>(DomainCondition.ByParentDomain,
                e => ((AccessLevel?)getAccessLevel.Evaluate(getDomain.Evaluate(e).Entity.Parent()!.Entity.MyMember()!.Role!.Entity)) > AccessLevel.None ||
                    ((AccessLevel?)getAccessLevel.Evaluate(getDomain.Evaluate(e).Entity.Parent()!.Entity.Parent()!.Entity.MyMember()!.Role!.Entity)) > AccessLevel.None,
                e =>
                {
                    var domain = compiledDomain(e);
                    List<MemberEntity?> members = [
                         domain.Parent()?.GetMyMember(),
                         domain.Parent()?.Parent()?.GetMyMember()                         
                    ];

                    return members.NotNull().Any(m => compiledAccessLevel(m.Role!.RetrieveFromCache()) != AccessLevel.None);
                });
        }
        else
        {
            TypeConditionLogic.Register<T>(DomainCondition.ByParentDomain,
                e => ((AccessLevel?)getAccessLevel.Evaluate(getDomain.Evaluate(e).Entity.Parent()!.Entity.MyMember()!.Role!.Entity)) > AccessLevel.None ||
                    ((AccessLevel?)getAccessLevel.Evaluate(getDomain.Evaluate(e).Entity.Parent()!.Entity.Parent()!.Entity.MyMember()!.Role!.Entity)) > AccessLevel.None);
        }
    }

    public static void RegisterDomainByChildren<T>(Expression<Func<T, Lite<IDomainEntity>>> getDomain,
    Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel,
    bool compile)
    where T : Entity
    {

        if (compile)
        {
            var compiledAccessLevel = getAccessLevel.Compile();
            var compiledDomain = getDomain.Compile();

            TypeConditionLogic.Register<T>(DomainCondition.ByChildrenDomain,
                e => getDomain.Evaluate(e).Children().Any(c => c.Entity.MyMember() != null &&
                    getAccessLevel.Evaluate(c.Entity.MyMember()!.Role!.Entity) != AccessLevel.None),
                e =>
                {
                    var children = compiledDomain(e).Children();
                    if (children.Count() == 0)
                        return false;
                    return children.Any(c => c.GetMyMember() != null && compiledAccessLevel(c.GetMyMember()!.Role!.RetrieveFromCache()) != AccessLevel.None);
                });
        }
        else
        {
            TypeConditionLogic.Register<T>(DomainCondition.ByChildrenDomain,
            e => getDomain.Evaluate(e).Entity.Parent()!.Entity.MyMember() != null &&
                getAccessLevel.Evaluate(getDomain.Evaluate(e).Entity.Parent()!.Entity.MyMember()!.Role!.Entity) != AccessLevel.None);
        }
    }

    public static void RegisterDomainDomainsCondition<T>(TypeConditionSymbol typeCondition,
        Expression<Func<T, Lite<IDomainEntity>>> getDomain,
        Expression<Func<T, IEnumerable<Lite<IDomainEntity>>>> getDomains,
        Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel,
        AccessLevel accesLevel)
       where T : Entity
    {
        TypeConditionLogic.Register<T>(typeCondition, e =>
        (AccessLevel?)getAccessLevel.Evaluate(getDomain.Evaluate(e).Entity.MyMember()!.Role!.Entity) == accesLevel ||
        getDomains.Evaluate(e).Any(d => (AccessLevel?)getAccessLevel.Evaluate(d.Entity.MyMember()!.Role!.Entity) == accesLevel));
    }

    public static void RegisterDomainQueryContext<T>(PropertyRoute prDomain, Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel) where T : Entity
    {
        var accessLevel = getAccessLevel.Compile();

        domainQueryContext.Add(typeof(T), new DomainQueryContext
        {
            AccessLevelPropertyRoutes = GetPropertyRoutes(getAccessLevel),
            IsAllowed = dr =>
            {
                var ta = TypeAuthLogic.GetAllowed(typeof(T));
                if (ta.MinUI() > TypeAllowedBasic.None)
                    return true; /*For user GetAllowedDomainQueriesForOwner*///throw new InvalidOperationException("Should not be called");

                var al = accessLevel(dr);

                if (al == AccessLevel.None)
                    return false;

                var tc = al switch
                {
                    AccessLevel.Admin => DomainCondition.Domain_Admin,
                    AccessLevel.Write => DomainCondition.Domain_Write,
                    AccessLevel.Read => DomainCondition.Domain_Read,
                     _ => throw new UnexpectedValueException(al)
                };

                var cond = ta.ConditionRules.FirstOrDefault(a => a.TypeConditions.Contains(tc));
                if (cond.TypeConditions == null)
                    return false;

                return cond.Allowed.GetUI() > TypeAllowedBasic.None;
            },
            Implementations =
                prDomain.PropertyRouteType == PropertyRouteType.Root ? Implementations.By(prDomain.RootType) :
                prDomain.PropertyRouteType == PropertyRouteType.FieldOrProperty && prDomain.Type.IsMList() ? prDomain.Add("Item").GetImplementations() :
                prDomain.GetImplementations()

        });
    }

    private static PropertyRoute[] GetPropertyRoutes(Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel)
    {
        if(getAccessLevel.Body.NodeType == ExpressionType.MemberAccess)
            return [PropertyRoute.Construct(getAccessLevel)];

        if(getAccessLevel.Body is ConditionalExpression ce)
        {
            return [
                PropertyRoute.Construct(Expression.Lambda<Func<DomainRoleEntity, AccessLevel>>(ce.IfTrue, getAccessLevel.Parameters)),
                PropertyRoute.Construct(Expression.Lambda<Func<DomainRoleEntity, AccessLevel>>(ce.IfFalse, getAccessLevel.Parameters)),
            ];
        }

        throw new InvalidOperationException("Not implemented");
    }

    class DomainQueryContext
    {
        public Implementations Implementations;
        public Func<DomainRoleEntity, bool> IsAllowed;
        public bool ForUserAssetsOwner;

        public PropertyRoute[] AccessLevelPropertyRoutes;
    }

    public static HashSet<Type> DomainQueriesForOwner = new HashSet<Type>();

    static Dictionary<Type, DomainQueryContext> domainQueryContext = new Dictionary<Type, DomainQueryContext>();

    public static Dictionary<PropertyRoute, List<Type>> GetAffectedTypesByProperty()
    {
        return (from dqc in domainQueryContext
                from pr in dqc.Value.AccessLevelPropertyRoutes
                select new { dqc, pr })
               .GroupToDictionary(a => a.pr, a => a.dqc.Key);
    }

    public static void RegisterDomain<T>(Expression<Func<T, Lite<IDomainEntity>>> getDomain, Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel, bool compile = false, PropertyRoute? overridePr = null,
        Func<T, Lite<IDomainEntity>>? getDomainFunc = null)
        where T : Entity
    {
        RegisterDomainCondition<T>(DomainCondition.Domain_Read, getDomain, getAccessLevel, compile, getDomainFunc, AccessLevel.Read);
        RegisterDomainCondition<T>(DomainCondition.Domain_Write, getDomain, getAccessLevel, compile, getDomainFunc, AccessLevel.Write);
        RegisterDomainCondition<T>(DomainCondition.Domain_Admin, getDomain, getAccessLevel, compile, getDomainFunc, AccessLevel.Admin);

        var pr = overridePr ?? PropertyRoute.Construct(getDomain);
        RegisterDomainQueryContext<T>(pr, getAccessLevel);
    }

    public static void RegisterDomains<T>(Expression<Func<T, IEnumerable<Lite<IDomainEntity>>>> getDomains, Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel, bool compile = false, PropertyRoute? overridePr = null,
        Func<T, IEnumerable<Lite<IDomainEntity>>>? getDomainsFunc = null)
    where T : Entity
    {
        RegisterDomainsCondition<T>(DomainCondition.Domain_Read, getDomains, getAccessLevel, compile, getDomainsFunc, AccessLevel.Read);
        RegisterDomainsCondition<T>(DomainCondition.Domain_Write, getDomains, getAccessLevel, compile, getDomainsFunc, AccessLevel.Write);
        RegisterDomainsCondition<T>(DomainCondition.Domain_Admin, getDomains, getAccessLevel, compile, getDomainsFunc, AccessLevel.Admin);

        var pr = overridePr ?? PropertyRoute.Construct(getDomains);
        RegisterDomainQueryContext<T>(pr, getAccessLevel);
    }

    public static void RegisterDomainDomains<T>(
        Expression<Func<T, Lite<IDomainEntity>>> getDomain,
        Expression<Func<T, IEnumerable<Lite<IDomainEntity>>>> getDomains,
        Expression<Func<DomainRoleEntity, AccessLevel>> getAccessLevel, PropertyRoute pr)
        where T : Entity
    {
        RegisterDomainDomainsCondition<T>(DomainCondition.Domain_Read, getDomain, getDomains, getAccessLevel, AccessLevel.Read);
        RegisterDomainDomainsCondition<T>(DomainCondition.Domain_Write, getDomain, getDomains, getAccessLevel, AccessLevel.Write);
        RegisterDomainDomainsCondition<T>(DomainCondition.Domain_Admin, getDomain, getDomains, getAccessLevel, AccessLevel.Admin);

        RegisterDomainQueryContext<T>(pr, getAccessLevel);
    }

    public static HashSet<Lite<QueryEntity>> GetAllowedDomainQueriesForOwner()
    {
        var members = GetMembers(UserEntity.Current);

        return DomainQueriesForOwner.Where(a =>
        {
            var isAllowed = domainQueryContext[a].IsAllowed;
            return members.Any(m => isAllowed(m.Value.Role.RetrieveFromCache()));
        })
        .Select(a => QueryLogic.GetQueryEntity(a).ToLite())
        .ToHashSet();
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
