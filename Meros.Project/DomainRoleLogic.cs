using Signum.Authorization;
using Signum.Security;
using Signum.Word;
using System.Collections.Concurrent;
using System.Collections.Frozen;
using Signum.Alerts;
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

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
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
                    e.OnlyFor
                });

            sb.Include<MemberEntity>()
                .WithExpressionFrom((IDomainEntity domain) => domain.Members())
                .WithExpressionFrom((UserEntity u) => u.Members())
                .WithUniqueIndex(m => new { m.User, m.Domain })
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

        }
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
