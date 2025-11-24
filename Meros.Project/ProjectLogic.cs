using Meros.Project.Customers;
using Meros.Project.Orders;
using Microsoft.AspNetCore.Routing;
using Microsoft.SqlServer.Types;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Files;
using Signum.Files.FileTypeAlgorithms;
using Signum.Security;
using Signum.Utilities.ExpressionTrees;
using System.Collections.Concurrent;
using System.Collections.Frozen;
using System.Linq.Expressions;
using System.Threading;

namespace Meros.Project;

public static class ProjectLogic
{
    static Func<Lite<DomainRoleEntity>?> getPMRole = null!;
    public static Lite<DomainRoleEntity>? DefaultPMRole
    {
        get { return getPMRole(); }
    }

    static Func<Lite<DomainRoleEntity>?> getMemberRole = null!;
    public static Lite<DomainRoleEntity>? DefaultMemberRole
    {
        get { return getMemberRole(); }
    }

    public static Func<MemberEntity, bool> memberIsUsed = m => false;
    
    public static Func<Lite<ProjectEntity>, List<ProjectEmailRecipientEmbedded>> getEmailRecepients = null!;

    public static List<ProjectEmailRecipientEmbedded> EmailRecepients(Lite<ProjectEntity> project) 
    { 
        var list = new List<ProjectEmailRecipientEmbedded>();

        foreach(var item in getEmailRecepients.GetInvocationListTyped())
        {
            list.AddRange(item(project));
        }
        return list;
    }

    public static event Action<ProjectEntity> OnSave = null!;

    public static event Action<ProjectEntity, Lite<ProjectEntity>> OnDeleteWithAlternative = null!;

    static Dictionary<Type, Func<Lite<IDomainEntity>, IDomainEntity>> RetrieveFromCacheDictionary = new Dictionary<Type, Func<Lite<IDomainEntity>, IDomainEntity>>();

    public static void RegisterRetrieveFromCache<T>(Func<Lite<T>, T> retrieveFromCache)
        where T : Entity, IDomainEntity
    {
        RetrieveFromCacheDictionary.Add(typeof(T), (Lite<IDomainEntity> e) => retrieveFromCache((Lite<T>)e));
    }

    public static IDomainEntity RetrieveFromCache(this Lite<IDomainEntity> domain)
    {
        return RetrieveFromCacheDictionary.GetOrThrow(domain.EntityType)(domain);
    }

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Projects(this UserEntity e) =>
        As.Expression(() => e.Domains().Where(d => d is ProjectEntity).Select(d => (ProjectEntity)d));

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> ActiveProjects(this UserEntity e) =>
        As.Expression(() => e.Domains().Where(d => d is ProjectEntity && ((ProjectEntity)d).State == ProjectState.Active).Select(d => (ProjectEntity)d));

    [AutoExpressionField]
    public static IQueryable<Lite<UserEntity>> AdminUsers(this ProjectEntity proj) =>
        As.Expression(() => Database.Query<MemberEntity>().Where(dm => dm.Domain.Is(proj.ToLite()) && 
            dm.Role!.Entity.Project == AccessLevel.Admin && !dm.Deleted).Select(a => a.User));

    [AutoExpressionField]
    public static bool IsAdmin(this ProjectEntity proj) =>
        As.Expression(() => proj.AdminUsers().Any(u => u.Is(UserEntity.Current)));

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm projectChartFileFolder, Func<Lite<DomainRoleEntity>?> getPMRoleConfig, Func<Lite<DomainRoleEntity>?> getMemberRoleConfig)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(UserEntity), typeof(UserProjectMixin));

        getPMRole = getPMRoleConfig;
        getMemberRole = getMemberRoleConfig;

        sb.Include<ProjectEntity>()
          .WithExpressionTo(p => p.Users())
          .WithExpressionFrom((UserEntity u) => u.Projects())
          .WithQuery(() => p => new
          {
              Entity = p,
              p.Id,
              p.Name,
              p.Manager,
              p.State,
          });

        RegisterRetrieveFromCache((Lite<ProjectEntity> p) => p.RetrieveFromCache());

        PropertyAuthLogic.SetMaxAutomaticUpgrade(PropertyRoute.Construct((ProjectEntity p) => p.EnableEncryption), PropertyAllowed.Read);
        PermissionLogic.RegisterTypes(typeof(ProjectPermission));

        QueryLogic.Expressions.Register((ProjectEntity p) => p.AdminUsers(), ProjectMessage.AdminUsers);
        QueryLogic.Expressions.Register((ProjectEntity p) => p.IsAdmin(), ProjectMessage.IsAdmin);
        QueryLogic.Expressions.Register((UserEntity u) => u.ActiveProjects(), ProjectMessage.ActiveProjects);

        projectChartFileFolder.OnlyImages = true;
        FileTypeLogic.Register(ProjectFileType.ChartFile, projectChartFileFolder);

        getEmailRecepients += project => Database.Query<MemberEntity>().Where(pm => pm.Domain.Is(project) && !pm.Deleted && pm.User.Entity.Email.HasText())
                .Select(pm => new ProjectEmailRecipientEmbedded
                {
                    Name = pm.ToString()!,
                    Email = pm.User.Entity.Email!,
                    Source = pm.ToLite(),
                }).ToList();

        OnDeleteWithAlternative += (ProjectEntity toDelete, Lite<ProjectEntity> alternative) =>
        {
            var membersQuery = Database.Query<MemberEntity>().Where(pm => pm.Domain.Is(toDelete) &&
                Database.Query<MemberEntity>().Any(pma => pma.Domain.Is(alternative) && pma.User.Is(pm.User)));
            var existingMembers = membersQuery.ToList();
            var users = existingMembers.Select(pm => pm.User);

            var alternativeMembers = Database.Query<MemberEntity>().Where(pm => pm.Domain.Is(alternative) && users.Contains(pm.User)).ToDictionary(pm => pm.User, pm => pm.ToLite());

            foreach (var member in existingMembers)
                Administrator.MoveAllForeignKeys(member.ToLite(), alternativeMembers.GetOrThrow(member.User));
            
            membersQuery.UnsafeDelete();
        };

        getEmailRecepients += project => Database.Query<ExternalMemberEntity>().Where(epm => epm.Domain.Is(project) && !epm.Deleted && epm.Email.HasText())
                .Select(epm => new ProjectEmailRecipientEmbedded
                {
                    Name = epm.ToString()!,
                    Email = epm.Email!,
                    Source = epm.ToLite(),
                }).ToList();


        ProjectCache = sb.GlobalLazy(() => Database.Query<ProjectEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(ProjectEntity)));

        sb.Schema.EntityEvents<UserEntity>().PreUnsafeDelete += query =>
        {
            query.SelectMany(u => Database.Query<MemberEntity>().Where(pm => pm.User.Is(u))).UnsafeDelete();
            query.SelectMany(u => Database.Query<AlertEntity>().Where(pm => pm.Recipient.Is(u))).UnsafeDelete();
            return null;
        };

        AlertLogic.RegisterAlertType(ProjectAlert.AddedAsMemberOfProject, ProjectAlertMessage.YouHaveBeenAddedAsMemberOfTarget);
        AlertLogic.RegisterAlertType(ProjectAlert.RemovedAsMemberOfProject, ProjectAlertMessage.YouHaveBeenRemovedAsMemberOfTarget);
        AlertLogic.RegisterAlertType(ProjectAlert.NewProjectMember, ProjectAlertMessage._0HaveBeenAddedAsMemberOfTarget);
        AlertLogic.RegisterAlertType(ProjectAlert.ProjectMemberRemoved, ProjectAlertMessage._0HaveBeenRemovedAsMemberOfTarget);

        ProjectGraph.Register();
        AccessTokenLogic.Start(sb);
        OrganizationalUnitLogic.Start(sb);
        ProjectClassificationLogic.Start(sb);
        DomainRoleLogic.Start(sb);
    }

    public static void RegisterTypeConditions()
    {
        DomainRoleLogic.RegisterDomain<MemberEntity>(m => m.Domain, dr => dr.Member, compile: true);
        DomainRoleLogic.RegisterDomain<ExternalMemberEntity>(em => em.Domain, dr => dr.Member);

        DomainRoleLogic.RegisterDomain<ProjectEntity>(prj => prj.ToLite(), dr => dr.Project, compile: true, overridePr: PropertyRoute.Root(typeof(ProjectEntity)));
        DomainRoleLogic.RegisterDomain<ProjectClassificationEntity>(pc => pc.Project, dr => dr.Project);
        DomainRoleLogic.RegisterDomains<PlanningGroupEntity>(pg => pg.Projects, dr => dr.Project, overridePr: PropertyRoute.Construct((PlanningGroupEntity p) => p.Projects[0]));
        DomainRoleLogic.RegisterDomains<CustomerEntity>(c => c.Projects().Select(a => a.ToLite()), dr => dr.Project, overridePr: PropertyRoute.Construct((CustomerProjectEntity p) => p.Project),
            getDomainsFunc: c => c.ToLite().GetProjects());
        DomainRoleLogic.RegisterDomain<CustomerProjectEntity>(cp => cp.Project, dr => dr.Project, compile: true);

        TypeConditionLogic.Register(DomainCondition.Domain_Read,
            (CustomerGroupEntity cg) => Database.Query<CustomerProjectEntity>().Any(o => o.InCondition(DomainCondition.Domain_Read) && o.Customer.Entity.Groups.Contains(cg)),
            (CustomerGroupEntity cg) => cg.ToLite().GetCustomersFromCache().Any(c => c.InCondition(DomainCondition.Domain_Read))
            );
        TypeConditionLogic.Register(DomainCondition.Domain_Write,
            (CustomerGroupEntity cg) => Database.Query<CustomerProjectEntity>().Any(o => o.InCondition(DomainCondition.Domain_Write) && o.Customer.Entity.Groups.Contains(cg)),
            (CustomerGroupEntity cg) => cg.ToLite().GetCustomersFromCache().Any(c => c.InCondition(DomainCondition.Domain_Write))
            );
        TypeConditionLogic.Register(DomainCondition.Domain_Admin,
            (CustomerGroupEntity cg) => Database.Query<CustomerProjectEntity>().Any(cp => cp.InCondition(DomainCondition.Domain_Admin) && cp.Customer.Entity.Groups.Contains(cg)),
            (CustomerGroupEntity cg) => cg.ToLite().GetCustomersFromCache().Any(c => c.InCondition(DomainCondition.Domain_Admin))
            );

        DomainRoleLogic.RegisterDomains<UserEntity>(u => u.Domains().Select(p => p.ToLite()), dr => dr.Project, overridePr: PropertyRoute.Construct((MemberEntity p) => p.Domain),
            getDomainsFunc: u => u.ToLite().GetMembers().Select(a => a.Value.Domain));
    }

    static ResetLazy<FrozenDictionary<Lite<ProjectEntity>, ProjectEntity>> ProjectCache = null!;
    public static ProjectEntity RetrieveFromCache(this Lite<ProjectEntity> project)
    {
        return ProjectCache.Value.GetOrThrow(project);
    }

    public class ProjectGraph : Graph<ProjectEntity, ProjectState>
    {
        public static void Register()
        {
            GetState = p => p.State;

            new Execute(ProjectOperation.Save)
            {
                FromStates = { ProjectState.Active },
                ToStates = { ProjectState.Active },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (proj, _) => 
                { 
                    OnSave?.Invoke(proj);                    
                },
            }.Register();

            new Execute(ProjectOperation.Archive)
            {
                FromStates = { ProjectState.Active },
                ToStates = { ProjectState.Archived },
                Execute = (proj, _) =>
                {
                    proj.State = ProjectState.Archived;
                    proj.Phase = null;
                },
            }.Register();

            new Execute(ProjectOperation.Reactivate)
            {
                FromStates = { ProjectState.Archived },
                ToStates = { ProjectState.Active },
                Execute = (proj, _) =>
                {
                    proj.State = ProjectState.Active;
                    proj.Phase = ProjectPhase.Closing;
                },
            }.Register();

            new Delete(ProjectOperation.Delete)
            {
                FromStates = { ProjectState.Archived },
                Delete = (e, _) =>
                {
                    NotificationConfigLogic.DeleteAllConfigs(e.ToLite());
                    e.Delete();
                },
            }.Register();

            new Delete(ProjectOperation.DeleteWithAlternative)
            {
                FromStates = { ProjectState.Archived },
                Delete = (toDelete, args) =>
                {
                    NotificationConfigLogic.DeleteAllConfigs(toDelete.ToLite());

                    var alternative = args.GetArg<Lite<ProjectEntity>>();

                    OnDeleteWithAlternative?.Invoke(toDelete, alternative);

                    Administrator.MoveAllForeignKeys(toDelete.ToLite(), alternative);

                    toDelete.Delete();
                },
            }.Register();
        }
    }
}
