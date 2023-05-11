using Microsoft.SqlServer.Types;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Processes;
using Signum.Scheduler;
using System.Collections.Concurrent;
using System.Text.Json.Serialization;

namespace Meros.Project;

public static class ProjectLogic
{
    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Projects(this UserEntity u) =>
        As.Expression(() => Database.Query<ProjectMemberEntity>().Where(pm => pm.User.Is(u.ToLite()) && !pm.Deleted).Select(a => a.Project.Entity));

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

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodInfo.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(UserEntity), typeof(ProjectUserMixin));

            sb.Include<ProjectEntity>()
              .WithExpressionFrom((UserEntity u) => u.Projects())
              .WithExpressionTo(p => p.Users())
              .WithQuery(() => p => new
              {
                  Entity = p,
                  p.Id,
                  p.Name,
                  p.Description,
                  p.ProjectManager,
                  p.State,
              });

            QueryLogic.Expressions.Register((ProjectEntity p) => p.AdminUsers(), ProjectMessage.AdminUsers) ;
            QueryLogic.Expressions.Register((ProjectEntity p) => p.BillingUsers(), ProjectMessage.BillingUsers);
            QueryLogic.Expressions.Register((ProjectEntity p) => p.UsersWithProtocolAccess(), ProjectMessage.UsersWithProtocolAccess);
            QueryLogic.Expressions.Register((ProjectEntity p) => p.UsersWithProtocolAccessWrite(), ProjectMessage.UsersWithProtocolAccessWrite);
            QueryLogic.Expressions.Register((ProjectEntity p) => p.InvolvedUsers(), ProjectMessage.InvolvedUsers);

            sb.Include<ProjectMemberEntity>()
                .WithUniqueIndex(p => new { p.Project, p.User})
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

            ProjectCache = sb.GlobalLazy(() => Database.Query<ProjectEntity>().ToDictionary(a => a.ToLite()), new InvalidateWith(typeof(ProjectEntity)));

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
        }
    }

    static ResetLazy<Dictionary<Lite<ProjectEntity>, ProjectEntity>> ProjectCache = null!;
    public static ProjectEntity RetrieveFromCache(this Lite<ProjectEntity> project)
    {
        return ProjectCache.Value.GetOrThrow(project);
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
                    if(!proj.IsNew)
                    {
                        // move to 

                        //if (proj.InDB(a => a.ProjectPrefix) != proj.ProjectPrefix)
                        //{
                        //    proj.Tasks()
                        //    .UnsafeUpdate()
                        //    .Set(e => e.ProjectPrefix, e => proj.ProjectPrefix)
                        //    .Execute();
                        //}

                        //var prevEncrypted = proj.InDB(p => p.EncryptMeetingProtocols);
                        //if (proj.EncryptMeetingProtocols && !prevEncrypted && proj.MeetingProtocols().Any())
                        //    throw new InvalidOperationException(ProjectMessage.YouCanNotActivateEncryptionBecauseAlreadyHasUnEncryptedMeetingProtocols.NiceToString());

                        //if (prevEncrypted && !proj.EncryptMeetingProtocols && proj.MeetingProtocols().Any())
                        //    throw new InvalidOperationException(ProjectMessage.YouCanNotDisableEncryptionBecauseAlreadyHasEncryptedMeetingProtocols.NiceToString());

                        //var oldRiskCategory = proj.InDB(a => a.RiskManagement!.RiskCategoryTable);
                        //var newRiskCategory = proj.RiskManagement?.RiskCategoryTable;

                        //if (!oldRiskCategory.Is(newRiskCategory))
                        //{
                        //    if (newRiskCategory == null)
                        //        proj.RisksAndChances().UnsafeUpdate(r => r.Category, r => null);
                        //    else
                        //    {
                        //        proj.Save();
                        //        proj.RisksAndChances()
                        //        .Where(r => r.Probability.HasValue && r.Impact.HasValue && r.Type == RiskType.Risk)
                        //        .UnsafeUpdate(r => r.Category, r => r.Project.Entity.RiskManagement!.RiskCategoryTable!.Entity.GetRiskCategory(r.Probability!.Value, r.Impact!.Value));
                        //        proj.RisksAndChances()
                        //        .Where(r => r.Probability.HasValue && r.Impact.HasValue && r.Type == RiskType.Chance)
                        //        .UnsafeUpdate(r => r.Category, r => r.Project.Entity.RiskManagement!.ChanceCategoryTable!.Entity.GetRiskCategory(r.Probability!.Value, r.Impact!.Value));
                        //    }
                        //}                        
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
        }
    }
}
