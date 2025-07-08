using Microsoft.AspNetCore.Routing;
using Microsoft.SqlServer.Types;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Files;
using Signum.Security;
using Signum.Utilities.ExpressionTrees;
using System.Collections.Concurrent;
using System.Collections.Frozen;
using System.Linq.Expressions;
using System.Threading;

namespace Meros.Project;

public static class ProjectLogic
{
    public static Func<ProjectMemberEntity, bool> memberIsUsed = m => false;
    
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

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Children(this ProjectEntity e) =>
        As.Expression(() => Database.Query<ProjectEntity>().Where(a => (bool)a.Route.IsDescendantOf(e.Route)));

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Parents(this ProjectEntity e) =>
        As.Expression(() => Database.Query<ProjectEntity>().Where(a =>  (bool)e.Route.IsDescendantOf(a.Route)));

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Projects(this UserEntity u) =>
        As.Expression(() => Database.Query<ProjectMemberEntity>().Where(pm => pm.User.Is(u.ToLite()) && !pm.Deleted).Select(a => a.Project.Entity));

    [AutoExpressionField]
    public static IQueryable<ProjectMemberEntity> ProjectMembers(this UserEntity u) =>
        As.Expression(() => Database.Query<ProjectMemberEntity>().Where(pm => pm.User.Is(u.ToLite()) && !pm.Deleted));

    [AutoExpressionField]
    public static IQueryable<Lite<UserEntity>> Users(this ProjectEntity proj) =>
        As.Expression(() => Database.Query<ProjectMemberEntity>().Where(pm => pm.Project.Is(proj.ToLite()) && !pm.Deleted).Select(a => a.User));

    [AutoExpressionField]
    public static ProjectMemberEntity? MyProjectMember(this ProjectEntity pro) =>
        As.Expression(() => pro.ProjectMembers().SingleOrDefaultEx(a => a.User.Is(UserEntity.Current) && !a.Deleted));

    [AutoExpressionField]
    public static IQueryable<Lite<UserEntity>> AdminUsers(this ProjectEntity proj) =>
        As.Expression(() => Database.Query<ProjectMemberEntity>()
        .Where(pm => pm.Project.Is(proj.ToLite()) && pm.ProjectAccess == ProjectAccessType.Admin && !pm.Deleted).Select(a => a.User));

    [AutoExpressionField]
    public static IQueryable<Lite<UserEntity>> BillingUsers(this ProjectEntity proj) =>
        As.Expression(() => Database.Query<ProjectMemberEntity>().Where(pm => pm.Project.Is(proj.ToLite()) && pm.HasBillingAccess && !pm.Deleted).Select(a => a.User));

    [AutoExpressionField]
    public static IQueryable<Lite<UserEntity>> UsersWithProtocolAccess(this ProjectEntity proj) =>
      As.Expression(() => Database.Query<ProjectMemberEntity>().Where(pm => pm.Project.Is(proj.ToLite()) && !pm.Deleted && pm.ProtocolAccess != ProtocolAccess.None).Select(a => a.User));

    [AutoExpressionField]
    public static IQueryable<Lite<UserEntity>> UsersWithProtocolAccessWrite(this ProjectEntity proj) =>
    As.Expression(() => Database.Query<ProjectMemberEntity>().Where(pm => pm.Project.Is(proj.ToLite()) && !pm.Deleted && pm.ProtocolAccess == ProtocolAccess.Write).Select(a => a.User));

    [AutoExpressionField]
    public static IQueryable<ProjectMemberEntity> ProjectMembers(this ProjectEntity proj) =>
        As.Expression(() => Database.Query<ProjectMemberEntity>().Where(pm => pm.Project.Is(proj.ToLite())));

    [AutoExpressionField]
    public static IQueryable<UserEntity> InvolvedUsers(this ProjectEntity proj) =>
       As.Expression(() => Database.Query<ProjectMemberEntity>().Where(pm => pm.Project.Is(proj.ToLite()) && !pm.Deleted && pm.OnlyForAccess == false).Select(a => a.User.Entity));

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm projectChartFileFolder)
    {
        if (sb.NotDefined(MethodInfo.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(UserEntity), typeof(UserProjectMixin));

            sb.Include<ProjectEntity>()
              .WithExpressionFrom((UserEntity u) => u.Projects())
              .WithExpressionTo(p => p.Users())
              .WithExpressionTo(p => p.MyProjectMember())
              .WithQuery(() => p => new
              {
                  Entity = p,
                  p.Id,
                  p.Name,
                  p.ProjectManager,
                  p.State,
              });

            PropertyAuthLogic.SetMaxAutomaticUpgrade(PropertyRoute.Construct((ProjectEntity p) => p.EnableEncryption), PropertyAllowed.Read);
            PermissionLogic.RegisterTypes(typeof(ProjectPermission));

            QueryLogic.Expressions.Register((ProjectEntity p) => p.AdminUsers(), ProjectMessage.AdminUsers) ;
            QueryLogic.Expressions.Register((ProjectEntity p) => p.BillingUsers(), ProjectMessage.BillingUsers);
            QueryLogic.Expressions.Register((ProjectEntity p) => p.UsersWithProtocolAccess(), ProjectMessage.UsersWithProtocolAccess);
            QueryLogic.Expressions.Register((ProjectEntity p) => p.UsersWithProtocolAccessWrite(), ProjectMessage.UsersWithProtocolAccessWrite);
            QueryLogic.Expressions.Register((ProjectEntity p) => p.InvolvedUsers(), ProjectMessage.InvolvedUsers);
            QueryLogic.Expressions.Register((ProjectEntity p) => p.Parents(), ProjectMessage.Parents);
            QueryLogic.Expressions.Register((ProjectEntity p) => p.Children(), ProjectMessage.Children);

            FileTypeLogic.Register(ProjectFileType.ChartFile, projectChartFileFolder);

            sb.Include<ProjectMemberEntity>()
                .WithUniqueIndex(p => new { p.Project, p.User })
                .WithExpressionFrom((ProjectEntity pe) => pe.ProjectMembers())
                .WithExpressionFrom((UserEntity u) => u.ProjectMembers())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.Abbreviation,
                    e.Position,
                    e.Company,
                    e.HasBillingAccess,
                    e.ProjectAccess,
                    e.Deleted,
                    e.Project,
                });

            UserWithClaims.FillClaims += (userWithClaims, user) =>
            {
                using(AuthLogic.Disable())
                    if(Database.Query<ProjectMemberEntity>().Any(pm => pm.User.Is(user) && !pm.Deleted && pm.OnlySamePractice))
                        userWithClaims.Claims["IsTimeApprover"] = true;
            };

            getEmailRecepients += project => Database.Query<ProjectMemberEntity>().Where(pm => pm.Project.Is(project) && !pm.Deleted && pm.User.Entity.Email.HasText())
                    .Select(pm => new ProjectEmailRecipientEmbedded
                    {
                        Name = pm.ToString()!,
                        Email = pm.User.Entity.Email!,
                        Source = pm.ToLite(),
                    }).ToList();

            OnDeleteWithAlternative += (ProjectEntity toDelete, Lite<ProjectEntity> alternative) =>
            {
                var membersQuery = Database.Query<ProjectMemberEntity>().Where(pm => pm.Project.Is(toDelete) &&
                    Database.Query<ProjectMemberEntity>().Any(pma => pma.Project.Is(alternative) && pma.User.Is(pm.User)));
                var existingMembers = membersQuery.ToList();
                var users = existingMembers.Select(pm => pm.User);

                var alternativeMembers = Database.Query<ProjectMemberEntity>().Where(pm => pm.Project.Is(alternative) && users.Contains(pm.User)).ToDictionary(pm => pm.User, pm => pm.ToLite());

                foreach (var member in existingMembers)
                    Administrator.MoveAllForeignKeys(member.ToLite(), alternativeMembers.GetOrThrow(member.User));
                
                membersQuery.UnsafeDelete();
            };

            sb.Include<ExternalProjectMemberEntity>()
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
                    e.Project,
                });

            getEmailRecepients += project => Database.Query<ExternalProjectMemberEntity>().Where(epm => epm.Project.Is(project) && !epm.Deleted && epm.Email.HasText())
                    .Select(epm => new ProjectEmailRecipientEmbedded
                    {
                        Name = epm.ToString()!,
                        Email = epm.Email!,
                        Source = epm.ToLite(),
                    }).ToList();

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

            QueryLogic.Expressions.Register((IProjectMember pm) => pm.Company);
            QueryLogic.Expressions.Register((IProjectMember pm) => pm.Abbreviation);

            sb.Include<OrganizationalUnitEntity>()
                  .WithSave(OrganizationalUnitOperation.Save)
                  .WithDelete(OrganizationalUnitOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name
                  });

            ProjectCache = sb.GlobalLazy(() => Database.Query<ProjectEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(ProjectEntity)));
            ProjectMemberCache = sb.GlobalLazy(() => new ConcurrentDictionary<Lite<UserEntity>, FrozenDictionary<Lite<ProjectEntity>, ProjectMemberEntity>>(),
                new InvalidateWith(typeof(ProjectMemberEntity)) { UseBaseImplementation = true });

            sb.Schema.EntityEvents<UserEntity>().PreUnsafeDelete += query =>
            {
                query.SelectMany(u => Database.Query<ProjectMemberEntity>().Where(pm => pm.User.Is(u))).UnsafeDelete();
                query.SelectMany(u => Database.Query<AlertEntity>().Where(pm => pm.Recipient.Is(u))).UnsafeDelete();
                return null;
            };

            AlertLogic.RegisterAlertType(ProjectAlert.AddedAsMemberOfProject, ProjectAlertMessage.YouHaveBeenAddedAsMemberOfTarget);
            AlertLogic.RegisterAlertType(ProjectAlert.RemovedAsMemberOfProject, ProjectAlertMessage.YouHaveBeenRemovedAsMemberOfTarget);
            AlertLogic.RegisterAlertType(ProjectAlert.NewProjectMember, ProjectAlertMessage._0HaveBeenAddedAsMemberOfTarget);
            AlertLogic.RegisterAlertType(ProjectAlert.ProjectMemberRemoved, ProjectAlertMessage._0HaveBeenRemovedAsMemberOfTarget);

            ProjectMemberGraph.Register();
            ExternalProjectMemberGraph.Register();
            ProjectGraph.Register();
            AccessTokenLogic.Start(sb);
            PracticeLogic.Start(sb);
        }
    }

    static ResetLazy<FrozenDictionary<Lite<ProjectEntity>, ProjectEntity>> ProjectCache = null!;
    public static ProjectEntity RetrieveFromCache(this Lite<ProjectEntity> project)
    {
        return ProjectCache.Value.GetOrThrow(project);
    }

    static ResetLazy<ConcurrentDictionary<Lite<UserEntity>, FrozenDictionary<Lite<ProjectEntity>, ProjectMemberEntity>>> ProjectMemberCache = null!;
    public static ProjectMemberEntity? GetProjectMember(this ProjectEntity project) => project.ToLite().GetProjectMember();
    public static ProjectMemberEntity? GetProjectMember(this Lite<ProjectEntity> project)
    {
        FrozenDictionary<Lite<ProjectEntity>, ProjectMemberEntity> dic = GetProjectMembers(UserEntity.Current);

        return dic.TryGetC(project);
    }

    public static FrozenDictionary<Lite<ProjectEntity>, ProjectMemberEntity> GetProjectMembers(this Lite<UserEntity> user)
    {
        return ProjectMemberCache.Value.GetOrAdd(user, user =>
        {
            using (ExecutionMode.Global())
            {
                return Database.Query<ProjectMemberEntity>().Where(pm => pm.User.Is(user) && !pm.Deleted).ToFrozenDictionaryEx(pm => pm.Project);
            }
        });
    }

    public class ProjectMemberGraph : Graph<ProjectMemberEntity>
    {
        public static void Register()
        {
            new Execute(ProjectMemberOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (pm, _) =>
                {
                    if (pm.IsNew)
                    {
                        if (!pm.User.Is(UserEntity.Current))
                            pm.Project.CreateAlert(ProjectAlert.AddedAsMemberOfProject, recipient: pm.User);

                        foreach (var u in pm.Project.UsersToNotify().Except(new[] { pm.User }))
                        {
                            pm.Project.CreateAlert(ProjectAlert.NewProjectMember, textArguments: new[] { pm.User.ToString() }, recipient: u);
                        }
                    }
                },
            }.Register();

            new ConstructFrom<ProjectMemberEntity>(ProjectMemberOperation.CopyToAnotherProject)
            {
                Construct = (pm, args) =>
                {
                    var project = args.GetArg<Lite<ProjectEntity>>();


                    return new ProjectMemberEntity
                    {
                        Project = project,
                        User = pm.User,
                        Abbreviation = pm.Abbreviation,
                        ProjectAccess = pm.ProjectAccess,
                        ProtocolAccess = pm.ProtocolAccess,
                        Company = pm.Company,
                        Position = pm.Position,
                    }.Save();
                },
            }.Register();

            new Delete(ProjectMemberOperation.Delete)
            {
                Delete = (pm, _) => 
                {
                    if (!pm.User.Is(UserEntity.Current))
                        pm.Project.CreateAlert(ProjectAlert.RemovedAsMemberOfProject, recipient: pm.User);

                    foreach (var u in pm.Project.UsersToNotify().Except(new[] { pm.User }))
                    {
                        pm.Project.CreateAlert(ProjectAlert.ProjectMemberRemoved, textArguments: new[] { pm.User.ToString() }, recipient: u);
                    }

                    pm.Delete();
                },
            }.Register();
        }
    }

    public class ExternalProjectMemberGraph : Graph<ExternalProjectMemberEntity>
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

            new ConstructFrom<ExternalProjectMemberEntity>(ExternalProjectMemberOperation.CopyToAnotherProject)
            {
                Construct = (pm, args) =>
                {
                    var project = args.GetArg<Lite<ProjectEntity>>();

                    return new ExternalProjectMemberEntity
                    {
                        Project = project,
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
                    if(proj.IsNew)
                    {
                        proj.SetRoute();
                    }
                    else
                    {
                        var oldParent = proj.InDB(n => n.Parent);

                        if (!oldParent.Is(proj.Parent))
                        {
                            proj.SetRoute();
                            proj.Save();
                        }
                        OnSave?.Invoke(proj);
                    }
                },
            }.Register();

            new Execute(ProjectOperation.Archive)
            {
                FromStates = { ProjectState.Active },
                ToStates = { ProjectState.Archived },
                Execute = (proj, _) =>
                {
                    proj.State = ProjectState.Archived;
                },
            }.Register();

            new Execute(ProjectOperation.Reactivate)
            {
                FromStates = { ProjectState.Archived },
                ToStates = { ProjectState.Active },
                Execute = (proj, _) =>
                {
                    proj.State = ProjectState.Active;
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
    
    static SqlHierarchyId LastChild(SqlHierarchyId parentRoute) 
    {
        using (ExecutionMode.Global())
            return Database.Query<ProjectEntity>()
                .Where(t => (bool)(t.Route.GetAncestor(1) == parentRoute))
                .Select(c => (SqlHierarchyId?)c.Route)
                .OrderByDescending(n => n).FirstOrDefault() ?? SqlHierarchyId.Null;
    }

    public static ProjectEntity SetRoute(this ProjectEntity node) 
    {
        var parentRoute = node.Parent != null ? node.Parent.InDB(a => a.Route) : SqlHierarchyId.GetRoot();
        var lastChild = LastChild(parentRoute);
        node.Route = parentRoute.GetDescendant(lastChild, SqlHierarchyId.Null);

        return node;
    }

}
