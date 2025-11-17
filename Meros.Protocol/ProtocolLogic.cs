using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.EMMA;
using DocumentFormat.OpenXml.Office2016.Drawing.ChartDrawing;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using Meros.Project;
using Meros.Project.Customers;
using Microsoft.AspNetCore.Html;
using Microsoft.Graph;
using Microsoft.Graph.Models;
using Microsoft.VisualStudio.Services.Common;
using Newtonsoft.Json;
using Signum.Alerts;
using Signum.API;
using Signum.Authorization;
using Signum.Authorization.ActiveDirectory;
using Signum.Authorization.ActiveDirectory.Azure;
using Signum.Authorization.Rules;
using Signum.DynamicQuery.Tokens;
using Signum.Excel;
using Signum.Files;
using Signum.Mailing;
using Signum.Mailing.Templates;
using Signum.Security;
using Signum.Templating;
using Signum.UserAssets.Queries;
using Signum.Utilities.Reflection;
using Signum.Word;
using System;
using System.Collections.Frozen;
using System.Globalization;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using Filter = Signum.DynamicQuery.Filter;
using SpreadSheet = DocumentFormat.OpenXml.Spreadsheet;
namespace Meros.Protocol;

public static class ProtocolLogic
{
    public static Action<ProtocolPointEntity> CreateRisk = null!;

    static Func<Lite<WordTemplateEntity>?> getMeetingProtocolReportTemplate = null!;
    public static Lite<WordTemplateEntity>? MeetingProtocolReportTemplate
    {
        get { return getMeetingProtocolReportTemplate(); }
    }

    static Func<FileEmbedded?> getExcelTemplate = null!;
    public static FileEmbedded? ExcelTemplate
    {
        get { return getExcelTemplate(); }
    }

    static Func<ActiveDirectoryConfigurationEmbedded> getActiveDirectory = null!;
    public static ActiveDirectoryConfigurationEmbedded ActiveDirectoryConfig
    {
        get { return getActiveDirectory(); }
    }

    static readonly Lazy<TextTemplateParser.BlockNode> ProtocolTemplate = new Lazy<TextTemplateParser.BlockNode>(() => TextTemplateParser.Parse(
                        Encoding.UTF8.GetString(typeof(ProtocolLogic).Assembly.GetManifestResourceStream("Meros.Protocol.Protocol.html")!.ReadAllBytes()),
                        QueryLogic.Queries.QueryDescription(typeof(MeetingProtocolEntity)),
                        typeof(MeetingProtocolHtmlModel)));


    [AutoExpressionField]
    public static IQueryable<ProtocolPointEntity> ProtocolPoints(this UserEntity u) =>
        As.Expression(() => Database.Query<ProtocolPointEntity>()
            .Where(pp => pp.Responsible is Lite<MemberEntity> && ((Lite<MemberEntity>)pp.Responsible).Entity.User.Is(u) &&
            (pp.State == ProtocolPointState.Open || pp.State == ProtocolPointState.InProgress)));

    [AutoExpressionField]
    public static bool IsWatched(this ProtocolPointEntity pp) =>
        As.Expression(() => Database.Query<WatchedProtocolPointEntity>().Any(wpp => wpp.ProtocolPoint.Is(pp) && wpp.User.Is(UserEntity.Current)));

    [AutoExpressionField]
    public static IQueryable<Lite<UserEntity>> WatchingUsers(this ProtocolPointEntity pp) =>
        As.Expression(() => Database.Query<WatchedProtocolPointEntity>().Where(wpp => wpp.ProtocolPoint.Is(pp)).Select(w => w.User));

    [AutoExpressionField]
    public static IQueryable<Lite<UserEntity>> UsersWithProtocolAccess(this IDomainEntity domain) =>
        As.Expression(() => Database.Query<MemberEntity>().Where(dm => dm.Domain.Is(domain.ToLite()) && !dm.Deleted && dm.Role!.Entity.Mixin<DomainRoleProtocolMixin>().Protocol != AccessLevel.None).Select(a => a.User));

    [AutoExpressionField]
    public static IQueryable<Lite<UserEntity>> UsersWithProtocolAccessWrite(this IDomainEntity domain) =>
        As.Expression(() => Database.Query<MemberEntity>().Where(dm => dm.Domain.Is(domain.ToLite()) && !dm.Deleted && dm.Role!.Entity.Mixin<DomainRoleProtocolMixin>().Protocol == AccessLevel.Write).Select(a => a.User));

    [AutoExpressionField]
    public static IQueryable<MeetingProtocolEntity> MeetingProtocols(this IDomainEntity pr) =>
        As.Expression(() => Database.Query<MeetingProtocolEntity>().Where(a => a.Domain.Is(pr)));

    [AutoExpressionField]
    public static IQueryable<ProtocolPointEntity> ProtocolPoints(this ProjectEntity pr) =>
        As.Expression(() => Database.Query<ProtocolPointEntity>().Where(a => a.Domain.Is(pr)));

    [AutoExpressionField]
    public static IQueryable<ProtocolPointEntity> ProtocolPoints(this MeetingProtocolEntity pr) =>
        As.Expression(() => Database.Query<ProtocolPointEntity>().Where(a => a.MeetingProtocol.Is(pr)));

    [AutoExpressionField]
    public static IQueryable<ProtocolPointEntity> Following(this ProtocolPointEntity e) =>
        As.Expression(() => Database.Query<ProtocolPointEntity>().Where(a => a.Previous.Is(e)));

    [AutoExpressionField]
    public static AgendaPointEmbedded? AgendPoint(this ProtocolPointEntity pp) =>
        As.Expression(() => pp.MeetingProtocol == null ? null : pp.MeetingProtocol.Entity.Agenda.SingleOrDefault(a => a.Index == pp.AgendaIndex));

    [AutoExpressionField]
    public static string ResponsibleName(this ProtocolPointEntity e) => As.Expression(() =>
        e.IsAll ? ProtocolMessage.AllParticipants.NiceToString() : $"{e.Responsible}");

    [AutoExpressionField]
    public static MeetingProtocolEntity? Next(this MeetingProtocolEntity e) => As.Expression(() => Database.Query<MeetingProtocolEntity>().SingleOrDefault(mp => mp.Previous.Is(e)));

    [AutoExpressionField]
    public static ProtocolTemplateEntity? ReportTemplate(this MeetingProtocolEntity e) =>
    As.Expression(() => Database.Query<ProtocolTemplateEntity>()
        .Where(pt => pt.Domain.Is(e.Domain) && (pt.Customer == null || pt.Customer.Is(e.Customer)))
        .OrderByDescending(pt => pt.Customer)
        .FirstOrDefault());

    public static bool IsEncrypted(this Lite<ProjectEntity> project)
    {
        return project.RetrieveFromCache().EnableEncryption;
    }

    public static void Start(SchemaBuilder sb,
        Func<FileEmbedded?> getExcelTemplateConfig,
        Func<ActiveDirectoryConfigurationEmbedded> getActiveDirectoryConfig,
        IFileTypeAlgorithm protocolAttachmentFolder,
        IFileTypeAlgorithm protocolReportFileFolder,
        Func<Lite<WordTemplateEntity>?> getMeetingProtocolReportTemplateConfig)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(ProjectProtocolMixin));
        MixinDeclarations.AssertDeclared(typeof(DomainRoleEntity), typeof(DomainRoleProtocolMixin));

        getExcelTemplate = getExcelTemplateConfig;
        getActiveDirectory = getActiveDirectoryConfig;
        getMeetingProtocolReportTemplate = getMeetingProtocolReportTemplateConfig;

        sb.Include<MeetingProtocolEntity>()
            .WithUniqueIndex(a => new { a.Domain, a.MeetingType, a.Index })
            .WithUniqueIndexMList(a => a.Agenda, mle => new { mle.Parent, mle.Element.Index }, a => a.Element.Updating == false) //Makes problems when updating
            .WithUniqueIndexMList(a => a.Participants, mle => new { mle.Parent, mle.Element.Member })
            .WithExpressionFrom((IDomainEntity pr) => pr.MeetingProtocols())
            .WithExpressionTo(pr => pr.ProtocolPoints())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Title,
                e.MeetingType,
                e.Domain,
                e.Customer,
                e.Date,
                e.StartTime,
                e.EndTime,
            });

        QueryLogic.Expressions.Register((MeetingProtocolEntity e) => e.ReportTemplate(), ProjectMessage.ReportTemplate);
        QueryLogic.Expressions.Register((MeetingProtocolEntity e) => e.Next());

        QueryLogic.Expressions.Register((ProtocolPointEntity pr) => pr.Following(), ProtocolMessage.Following);
        QueryLogic.Expressions.Register((ProtocolPointEntity pr) => pr.IsWatched(), ProtocolMessage.IsWatched);
        QueryLogic.Expressions.Register((ProtocolPointEntity pp) => pp.ResponsibleName(), ProtocolMessage.ResponsibleName);

        QueryLogic.Expressions.Register((IDomainEntity p) => p.UsersWithProtocolAccess(), ProtocolMessage.UsersWithProtocolAccess);
        QueryLogic.Expressions.Register((IDomainEntity p) => p.UsersWithProtocolAccessWrite(), ProtocolMessage.UsersWithProtocolAccessWrite);

        AccessTokenLogic.RegisterAccessTokenType(AccessTokenProtocol.Confluence);

        MeetingProtocolGraph.Register();

        ProjectLogic.memberIsUsed = a => Database.Query<ProtocolPointEntity>().Any(pp => pp.Responsible.Is(a)) ||
            Database.MListQuery((MeetingProtocolEntity e) => e.Participants).Any(mle => mle.Element.Member.Is(a));

        FileTypeLogic.Register(MeetingProtocolFileType.Attachment, protocolAttachmentFolder);

        FileTypeLogic.Register(MeetingProtocolFileType.ReportFile, protocolReportFileFolder);

        EmailModelLogic.RegisterEmailModel<MeetingProtocolEmailModel>(null);

        sb.Include<MeetingTypeEntity>()
              .WithSave(ProtocolTypeOperation.Save)
              .WithDelete(ProtocolTypeOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Name,
                  e.ForProtocolPoint,
              });

        sb.Include<WatchedProtocolPointEntity>()
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.User,
                  e.ProtocolPoint
              });

        sb.Include<ProtocolPointEntity>()
              .WithUniqueIndex(a => new { a.MeetingProtocol, a.AgendaIndex, a.SubIndex }, a => a.Updating == false)
              .WithUniqueIndex(a => new { a.Domain, a.AgendaIndex, a.SubIndex }, a => a.MeetingProtocol == null)
              .WithExpressionTo(p => p.WatchingUsers())
              .WithExpressionFrom((UserEntity u) => u.ProtocolPoints())
              .WithExpressionFrom((ProjectEntity p) => p.ProtocolPoints())
              .WithQuery(() => DynamicQueryCore.Auto(Database.Query<ProtocolPointEntity>().Select(e => new
              {
                  Entity = e,
                  e.Id,
                  e.Date,
                  e.MeetingType,
                  AgendaDescription = e.AgendPoint()!.Description,
                  e.SubIndex,
                  e.Description,
                  e.Responsible,
                  e.Type,
                  e.Domain,
                  e.MeetingProtocol,
                  e.Deadline,
                  e.DoneOn,
                  e.Priority,
                  e.Print,
                  e.State,
                  e.Previous,
              })).ColumnDisplayName(a => a.AgendaDescription, ProtocolMessage.AgendaDescription));

        AlertLogic.RegisterAlertType(ProtocolPointAlert.ProtocolPointHasBeenModified, ProtocolPointAlertMessage.YourWatchingProtocolPointHasBeenModified);
        AlertLogic.RegisterAlertType(ProtocolPointAlert.FollowupProtocolPointHasBeenCreated, ProtocolPointAlertMessage.FollowupProtocolPointForPreviousWatchingProtocolPointHasBeenCreated);
        AlertLogic.RegisterAlertType(ProtocolPointAlert.NewProtocolPointAssignedToYou, ProtocolPointAlertMessage.YouHaveBeenAssignedToTarget);
        AlertLogic.RegisterAlertType(ProtocolPointAlert.NoLongerAssignedToProtocolPoint, ProtocolPointAlertMessage.YouAreNoLongerAssignedToTarget);

        ProtocolPointGraph.Register();

        sb.Include<ProtocolPointTypeEntity>()
              .WithSave(ProtocolPointTypeOperation.Save)
              .WithDelete(ProtocolPointTypeOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Abbreviation,
                  e.Name,
                  e.IsDefault,
                  e.RequiresDate,
              });

        sb.Include<ProtocolPointDecisionEntity>()
              .WithSave(ProtocolPointDecisionOperation.Save)
              .WithDelete(ProtocolPointDecisionOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Name,
              });

        sb.Include<ProtocolTemplateEntity>()
            .WithSave(ProtocolTemplateOperation.Save)
            .WithDelete(ProtocolTemplateOperation.Delete)
            .WithUniqueIndex(t => new { t.Domain, t.Customer })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Domain,
                e.Customer,
                e.Template
            });

        WordModelLogic.RegisterWordModel<MeetingProtocolWordModel>(null);

        if (sb.WebServerBuilder != null)
        {
            ProtocolServer.Start(sb.WebServerBuilder);
        }
    }

    public static void RegisterTypeConditions()
    {
        DomainRoleLogic.RegisterDomain<MeetingProtocolEntity>(mp => mp.Domain, dr => dr.Mixin<DomainRoleProtocolMixin>().Protocol);
        DomainRoleLogic.RegisterDomain<ProtocolPointEntity>(mp => mp.Domain, dr => dr.Mixin<DomainRoleProtocolMixin>().Protocol);
        DomainRoleLogic.RegisterDomain<MilestoneEntity>(mp => mp.Domain, dr => dr.Mixin<DomainRoleProtocolMixin>().Protocol);
        DomainRoleLogic.RegisterDomain<ProtocolTemplateEntity>(pt => pt.Domain, dr => dr.Mixin<DomainRoleProtocolMixin>().Protocol);

        TypeConditionLogic.Register(ProtocolCondition.Confidential, (MeetingProtocolEntity pro) => pro.Domain is Lite<ProjectEntity> && pro.IsConfidential && !pro.Participants.Any(p => p.Member is MemberEntity && ((MemberEntity)p.Member).User.Is(UserEntity.Current)));
        TypeConditionLogic.Register(ProtocolCondition.Confidential, (ProtocolPointEntity pp) => pp.Domain is Lite<ProjectEntity> && pp.MeetingProtocol != null && pp.MeetingProtocol.Entity.InCondition(ProtocolCondition.Confidential));

        TypeConditionLogic.Register(ProtocolCondition.Private, (ProtocolPointEntity pp) => pp.Domain is Lite<ProjectEntity> && pp.IsPrivate && !pp.CreatedBy.Is(UserEntity.Current) && (pp.Responsible != null && pp.Responsible.Entity is MemberEntity && !((MemberEntity)pp.Responsible.Entity).User.Is(UserEntity.Current)));
    }

    public class ProtocolPointGraph : Graph<ProtocolPointEntity>
    {
        public static void Register()
        {

            int GetNextSubIndex(Lite<IDomainEntity> pr)
            {
                return (Database.Query<ProtocolPointEntity>().Where(pp => pp.Domain.Is(pr) && pp.AgendaIndex == 0).Max(a => (int?)a.SubIndex) ?? 0) + 1;
            }

            new ConstructFrom<IDomainEntity>(ProtocolPointOperation.CreateProtocolPointFromProject)
            {
                Construct = (pr, args) =>
                {
                    var milestone = args?.TryGetArgC<Lite<MilestoneEntity>>();

                    return new ProtocolPointEntity
                    {
                        Domain = pr.ToLite(),
                        AgendaIndex = 0,
                        SubIndex = GetNextSubIndex(pr.ToLite()),
                        Type = Database.Query<ProtocolPointTypeEntity>().FirstOrDefault(a => a.IsDefault)!,
                        Milestone = milestone,
                    };
                },
            }.Register();

            new ConstructFrom<ProtocolPointEntity>(ProtocolPointOperation.CreateNextFromProtocolPoint)
            {
                CanConstruct = pp => pp.State.InState(ProtocolPointState.Open, ProtocolPointState.InProgress, ProtocolPointState.OnHold),
                Construct = (pp, _) => new ProtocolPointEntity
                {
                    Domain = pp.Domain,
                    SubIndex = GetNextSubIndex(pp.Domain),
                    Previous = pp.ToLite(),
                    AgendaIndex = 0,
                    MeetingProtocol = null,
                    MeetingType = null!,
                    Print = false,
                    Date = Clock.Today,
                    Deadline = pp.Deadline,
                    Decision = pp.Decision,
                    Description = pp.Description,
                    DoneOn = pp.DoneOn,
                    Priority = pp.Priority,
                    Responsible = pp.Responsible,
                    State = pp.State,
                    Type = pp.Type,
                    IsAll = pp.IsAll,
                },
            }.Register();

            new ConstructFrom<MeetingProtocolEntity>(ProtocolPointOperation.CreateProtocolPointFromMeetingProtocol)
            {
                Construct = (mp, _) => ProtocolPointFromMeetingProtocol(mp),
            }.Register();

            new Execute(ProtocolPointOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    if (e.IsNew)
                    {
                        e.SubIndex = (Database.Query<ProtocolPointEntity>().Where(pp => pp.MeetingProtocol.Is(e.MeetingProtocol) && pp.AgendaIndex == e.AgendaIndex).Max(pp => (int?)pp.SubIndex) ?? 0) + 1;
                        e.Description = e.Description.RemoveChars('\x2');
                        e.CreatedBy = UserEntity.Current;
                        if (e.Previous != null)
                        {
                            var wu = e.Previous.Retrieve().WatchingUsers().ToList();
                            if (wu.Any())
                            {
                                e.Save();
                                Database.Query<WatchedProtocolPointEntity>().Where(wpp => wpp.ProtocolPoint.Is(e.Previous))
                                    .UnsafeUpdate(wpp => wpp.ProtocolPoint, wpp => e.ToLite());

                                wu.ForEach(user =>
                                {
                                    e.CreateAlert(ProtocolPointAlert.FollowupProtocolPointHasBeenCreated, recipient: user, groupTarget: (Lite<Signum.Entities.Entity>)e.Domain);
                                });
                            }
                        }

                        if (e.Responsible != null && e.Responsible is Lite<MemberEntity> member)
                        {
                            e.Save();
                            e.CreateAlert(ProtocolPointAlert.NewProtocolPointAssignedToYou, recipient: member.InDB(m => m.User), groupTarget: (Lite<Signum.Entities.Entity>)e.Domain);
                        }
                    }
                    else
                    {
                        var oldData = e.InDB(pp => new { pp.Responsible, pp.AgendaIndex});
                        e.Updating = true;

                        if(oldData.AgendaIndex != e.AgendaIndex && e.MeetingProtocol != null)
                        {
                            var list = Database.Query<ProtocolPointEntity>().Where(pp => pp.MeetingProtocol.Is(e.MeetingProtocol) && !pp.Is(e))
                                .OrderBy(pp => pp.AgendaIndex).ThenBy(pp => pp.SubIndex).ToList();

                            e.SubIndex = (list.Where(l => l.AgendaIndex == e.AgendaIndex).Max(l => (int?)l.SubIndex) ?? 0) + 1;
                            e.Save();

                            UpdateSubIndex(e.MeetingProtocol, oldData.AgendaIndex);
                        }

                        e.Save();
                        e.Updating = false;
                        e.CreateResponsibleAlerts(oldData.Responsible);

                        if (e.WatchingUsers().Any())
                        {
                            e.WatchingUsers().ToList().ForEach(user => e.CreateAlert(ProtocolPointAlert.ProtocolPointHasBeenModified,
                                recipient: user, groupTarget: (Lite<Signum.Entities.Entity>)e.Domain));
                        }
                    }

                    CreateRisk?.Invoke(e);

                },
            }.Register();

            new Execute(ProtocolPointOperation.Move)
            {
                CanBeModified = true,
                Execute = (protocolPoint, args) =>
                {
                    var model = args.GetArg<ProtocolPointMoveModel>();
                    var list = Database.Query<ProtocolPointEntity>().Where(pp => pp.MeetingProtocol.Is(protocolPoint.MeetingProtocol))
                        .OrderBy(pp => pp.AgendaIndex).ThenBy(pp => pp.SubIndex).ToList();

                    if (model.OldIndex < model.NewIndex)
                        model.NewIndex--;
                    var item = list[model.OldIndex];
                    list.RemoveAt(model.OldIndex);
                    list.Insert(model.NewIndex, item);
                    var nlist = list.Where(pp => pp.AgendaIndex == item.AgendaIndex).ToList();
                    var subIndex = 1;
                    nlist.ForEach(l => l.SubIndex = subIndex++);
                    var changedList = list.Where(l => l.IsGraphModified).ToList();
                    changedList.ForEach(l => l.Updating = true);
                    changedList.SaveList();
                    changedList.ForEach(l => l.Updating = false);
                    changedList.SaveList();
                }
            }.Register();

            new Execute(ProtocolPointOperation.MigrateToAnotherProject)
            {
                CanExecute = e => e.MeetingProtocol != null ? ProtocolMessage.MigrateRelatedProtocol.NiceToString() : e.Domain is Lite<ProjectEntity> pe && pe.IsEncrypted() ?
                    ProtocolMessage.YouCanNotMigrateFromEncryptedProtocol.NiceToString() : null,
                Execute = (pp, args) =>
                {
                    var project = args.GetArg<Lite<ProjectEntity>>();

                    if (project.IsEncrypted())
                        throw new InvalidOperationException(ProtocolMessage.YouCanNotMigrateToEncryptedProject.NiceToString());

                    var model = args.GetArg<MissingMembersModel>();
                    ProtocolLogic.CreateMissingMembers(model, project);

                    pp.Domain = project;

                    if (pp.Responsible != null)
                    {
                        if (pp.Responsible is Lite<MemberEntity> pm)
                        {
                            var user = pm.InDB(p => p.User);
                            pp.Responsible = Database.Query<MemberEntity>().Where(pm => pm.Domain.Is(project) && pm.User.Is(user)).Select(pm => pm.ToLite()).SingleEx();
                        }
                        else if (pp.Responsible is Lite<ExternalMemberEntity> epm)
                        {
                            var name = epm.InDB(p => new { p.FirstName, p.LastName });
                            pp.Responsible = Database.Query<ExternalMemberEntity>().Where(pm => pm.Domain.Is(project) && pm.FirstName == name.FirstName && pm.LastName == name.LastName).Select(a => a.ToLite()).SingleEx();
                        }
                    }

                    pp.Save();
                },
            }.Register();

            new Execute(ProtocolPointOperation.Watch)
            {
                CanExecute = e =>
                e.State == ProtocolPointState.Done ? ValidationMessage._0ShouldBe1.NiceToString(ReflectionTools.GetPropertyInfo(() => e.State).NiceName(), ComparisonType.DistinctTo, e.State.NiceToString()) :
                e.IsWatched() ? ProtocolMessage.IsAlreadyBeingWatched.NiceToString() : null,
                ForReadonlyEntity = true,
                Execute = (e, _) =>
                {
                    new WatchedProtocolPointEntity
                    {
                        ProtocolPoint = e.ToLite(),
                        User = UserEntity.Current,
                    }.Save();
                },
            }.Register();


            new Execute(ProtocolPointOperation.Unwatch)
            {
                CanExecute = e => !e.IsWatched() ? ProtocolMessage.IsNotBeingWatched.NiceToString() : null,
                ForReadonlyEntity = true,
                Execute = (e, _) =>
                {
                    Database.Query<WatchedProtocolPointEntity>().Where(wpp => wpp.ProtocolPoint.Is(e) && wpp.User.Is(UserEntity.Current)).UnsafeDelete();
                },
            }.Register();

            new Delete(ProtocolPointOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.Delete();

                    if(e.MeetingProtocol != null)
                        UpdateSubIndex(e.MeetingProtocol, e.AgendaIndex);
                },
            }.Register();

        }

        private static void UpdateSubIndex(Lite<MeetingProtocolEntity> mp, int ai)
        {
            Database.Query<ProtocolPointEntity>().Where(pp => pp.MeetingProtocol!.Is(mp) && pp.AgendaIndex == ai)
                .OrderBy(pp => pp.SubIndex)
                .Select((pp, i) => new { pp, Index = i + 1 })
                .UnsafeUpdatePart(a => a.pp)
                .Set(pp => pp.SubIndex, a => a.Index)
                .Execute();
        }
    }

    private static ProtocolPointEntity ProtocolPointFromMeetingProtocol(MeetingProtocolEntity mp)
    {
        return new ProtocolPointEntity
        {
            MeetingProtocol = mp.ToLite(),
            Domain = mp.Domain,
            MeetingType = mp.MeetingType.ToLite(),
            Date = mp.Date,
        };
    }

    public static void CreateMissingMembers(MissingMembersModel model, Lite<ProjectEntity> project)
    {
        var currentMembers = Database.Query<MemberEntity>().Where(pm => pm.Domain.Is(project)).Select(m => m.User).ToList();
        using (OperationLogic.AllowSave<MemberEntity>())
        {

            var list = Database.Query<MemberEntity>()
                .Where(pm => model.Members.Any(m => m.Is(pm))).ToList();
            
            list.Where(pm => !currentMembers.Any(m => m.Is(pm.User)))
                .Select(pm => new MemberEntity
                {
                    Domain = project,
                    User = pm.User,
                    Abbreviation = pm.Abbreviation,
                    Company = pm.Company,
                    Position = pm.Position,
                    Role = pm.Role,
                    OnlyForAccess = pm.OnlyForAccess,
                    Deleted = pm.Deleted,
                })
                .ToList()
                .SaveList();

        }
        var currentExternalMembers = Database.Query<ExternalMemberEntity>().Where(pm => pm.Domain.Is(project)).ToList();

        using (OperationLogic.AllowSave<ExternalMemberEntity>())
        {
            var list = Database.Query<ExternalMemberEntity>()
                .Where(epm => model.ExternalMembers.Any(m => m.Is(epm))).ToList();
            list.Where(epm => currentExternalMembers.None(m => m.SimilarTo(epm)))
                .Select(pm => new ExternalMemberEntity
                {
                    Domain = project,
                    FirstName = pm.FirstName,
                    LastName = pm.LastName,
                    Abbreviation = pm.Abbreviation,
                    Company = pm.Company,
                    Position = pm.Position,
                    ImplicitlyAddedAsParticipant = pm.ImplicitlyAddedAsParticipant,
                    Deleted = pm.Deleted,
                })
                .ToList()
                .SaveList();
        }
    }

    public class MeetingProtocolGraph : Graph<MeetingProtocolEntity>
    {
        public static void Register()
        {
            new ConstructFrom<IDomainEntity>(MeetingProtocolOperation.CreateMeetingProtocolFromProject)
            {
                Construct = (pr, args) =>
                {
                    var type = args.GetArg<Lite<MeetingTypeEntity>>();

                    var customer = args.TryGetArgC<Lite<CustomerEntity>>();
                    
                    var createFollowUp = args.GetArg<bool>();

                    if (createFollowUp)
                    {
                        var last = Database.Query<MeetingProtocolEntity>().Where(a => a.Domain.Is(pr) && a.MeetingType.Is(type) && a.Customer.Is(customer)).MaxBy(a => a.Date)!;
                        return last.ConstructFrom(MeetingProtocolOperation.CreateNextFromMeetingProtocol);
                    }

                    return new MeetingProtocolEntity
                    {
                        Domain = pr.ToLite(),
                        Date = Clock.Today,
                        MeetingType = type.Retrieve(),
                        Customer = customer,
                        Version = "1.0",
                    };
                },
            }.Register();

            new ConstructFrom<MeetingProtocolEntity>(MeetingProtocolOperation.CreateNextFromMeetingProtocol)
            {
                CanConstruct = mp => mp.Next() != null ? ProtocolMessage.TheMeetingProtocol0IsFollowingThisMeetingProtocol.NiceToString(mp.Next()!.ToString()) : null,
                Construct = (prot, _) =>
                {
                    var mp = new MeetingProtocolEntity
                    {
                        Previous = prot.ToLite(),
                        Title = prot.Title,
                        StartTime = prot.StartTime,
                        EndTime = prot.EndTime,
                        Domain = prot.Domain,
                        Date = Clock.Today,
                        MeetingType = prot.MeetingType,
                        Version = "1.0",
                        Customer = prot.Customer,
                        Participants = prot.Participants.Select(p => new ParticipantEmbedded { Member = p.Member, Position = p.Position, State = ParticupantState.Present }).ToMList(),
                        Agenda = prot.Agenda.Select(a => new AgendaPointEmbedded { Index = a.Index, Description = a.Description }).ToMList()
                    }.Execute(MeetingProtocolOperation.Save);

                    using (OperationLogic.AllowSave<ProtocolPointEntity>())
                        prot.ProtocolPoints().Where(pp => pp.State == ProtocolPointState.InProgress || pp.State == ProtocolPointState.Open)
                        .Where(pp => !Database.Query<ProtocolPointEntity>().Any(pp2 => pp2.Previous.Is(pp)))
                        .Select(pp => new ProtocolPointEntity
                        {
                            MeetingProtocol = mp.ToLite(),
                            Domain = mp.Domain,
                            MeetingType = mp.MeetingType.ToLite(),
                            Date = mp.Date,
                            Decision = pp.Decision,
                            Responsible = pp.Responsible,
                            AgendaIndex = pp.AgendaIndex,
                            SubIndex = pp.SubIndex,
                            Description = pp.Description,
                            Type = pp.Type,
                            Deadline = pp.Deadline,
                            Priority = pp.Priority,
                            State = pp.State,
                            Print = pp.Print,
                            Confluence = pp.Confluence,
                            IsAll = pp.IsAll,
                            Previous = pp.ToLite(),
                        }).SaveList();
                    return mp;
                },
            }.Register();

            new Execute(MeetingProtocolOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    if (e.IsNew)
                    {
                        e.Index = (Database.Query<MeetingProtocolEntity>().Where(p => p.Domain.Is(e.Domain) && p.MeetingType.Is(e.MeetingType)).Max(a => a.Index) ?? 0) + 1;
                    }
                },
            }.Register();

            new Execute(MeetingProtocolOperation.MigrateToAnotherProject)
            {
                CanExecute = e => e.Domain is Lite<ProjectEntity> pe && pe.IsEncrypted() ? ProtocolMessage.YouCanNotMigrateFromEncryptedProtocol.NiceToString() : null,
                Execute = (mp, args) =>
                {
                    var project = args.GetArg<Lite<ProjectEntity>>();

                    if (project.IsEncrypted())
                        throw new InvalidOperationException(ProtocolMessage.YouCanNotMigrateToEncryptedProject.NiceToString());


                    var model = args.GetArg<MissingMembersModel>();
                    ProtocolLogic.CreateMissingMembers(model, project);

                    mp.Domain = project;

                    var targetProjectMembers = Database.Query<MemberEntity>().Where(m => m.Domain.Is(project)).ToDictionaryEx(a => a.User);
                    var targetExternalProjectMembers = Database.Query<ExternalMemberEntity>().Where(m => m.Domain.Is(project)).ToList().DistinctBy(a => new { a.FirstName, a.LastName }).ToDictionaryEx(a => new { a.FirstName, a.LastName });

                    mp.Participants.ForEach(p =>
                    {
                        p.Member =
                            p.Member is MemberEntity pm ? targetProjectMembers.GetOrThrow(pm.User) :
                            p.Member is ExternalMemberEntity epm ? targetExternalProjectMembers.GetOrThrow(new { epm.FirstName, epm.LastName }) :
                            throw new UnexpectedValueException(p.Member);
                    });

                    var pmDic = mp.ProtocolPoints().ToList().Where(pp => pp.Responsible != null).DistinctBy(pp => pp.Responsible).Select(pp => pp.Responsible!.Retrieve()).ToDictionary(r => r.ToLite());

                    using (OperationLogic.AllowSave<ProtocolPointEntity>())
                    {
                        mp.ProtocolPoints().ToList().ForEach(pp =>
                        {
                            pp.Domain = project;

                            if (pp.Responsible != null)
                            {
                                pp.Responsible =
                                pp.Responsible is Lite<MemberEntity> pm ? targetProjectMembers.GetOrThrow(pm.InDB(p => p.User)).ToLite() :
                                pp.Responsible is Lite<ExternalMemberEntity> epm ? targetExternalProjectMembers.GetOrThrow(epm.InDB(p => new { p.FirstName, p.LastName })).ToLite() :
                                throw new UnexpectedValueException(pp.Responsible);
                            }
                            pp.Save();
                        });
                    }

                    mp.Index = (Database.Query<MeetingProtocolEntity>().Where(p => p.Domain.Is(mp.Domain) && p.MeetingType.Is(mp.MeetingType)).Max(a => a.Index) ?? 0) + 1;

                    mp.Save();
                },
            }.Register();

            new Execute(MeetingProtocolOperation.Generate)
            {
                CanExecute = e => e.Domain is Lite<ProjectEntity> pe && pe.IsEncrypted() ? ProtocolMessage.YouCanNotGenerateFileForEncryptedProtocol.NiceToString() : null,

                Execute = (pr, _) =>
                {
                    var tempate = pr.ReportTemplate()?.Template ?? ProtocolLogic.MeetingProtocolReportTemplate ?? throw new InvalidOperationException(ProtocolMessage.MeetingProtocolTemplateNotFound.NiceToString());

                    var file = tempate.CreateReportFileContent(pr, model: new MeetingProtocolWordModel(pr));
                    pr.GeneratedFile = new FilePathEmbedded(MeetingProtocolFileType.ReportFile, file.FileName, file.Bytes);
                    pr.Save();
                },
            }.Register();

            new Execute(MeetingProtocolOperation.SendToConfluence)
            {
                CanExecute = (pr) => pr.Domain is Lite<ProjectEntity> ? (
                    ((Lite<ProjectEntity>)pr.Domain).Retrieve().Mixin<ProjectProtocolMixin>().PushConfluence == null ? ProtocolMessage.ProjectConfluenceSettingIsNotConfigured.NiceToString() :
                        pr.Domain is Lite<ProjectEntity> pe && pe.IsEncrypted() ? ProtocolMessage.YouCanNotGenerateFileForEncryptedProtocol.NiceToString() : null) : 
                    ProjectMessage.NeedsAProject.NiceToString(),

                Execute = (pr, _) =>
                {
                    var syncConfig = ((Lite<Signum.Entities.Entity>)pr.Domain).Retrieve().Mixin<ProjectProtocolMixin>().PushConfluence!;
                    AccessTokenEntity? pat = GetAccessToken(pr);

                    if (pat == null)
                        throw new ApplicationException($"No {typeof(AccessTokenEntity).NiceName()} found for user {UserEntity.Current} compatible with project {pr.Domain}");

                    string tokenDecoded = $"{pat.Email}:{pat.PersonalAccessToken}";
                    byte[] data = ASCIIEncoding.ASCII.GetBytes(tokenDecoded);
                    var accessToken = Convert.ToBase64String(data);

                    var bodyHtml = GetMeetingProtocolHtml(pr);

                    var confPage = new ConfluencPage
                    {
                        title = $"{pr.Title} {pr.Date.ToShortDateString()} - {pr.Domain} ({pr.Version})",
                        type = "page",
                        space = new Space
                        {
                            key = syncConfig.SpaceKey
                        },
                        ancestors = new Ancestor[] { new Ancestor { id = syncConfig.ParentPageId ?? "" } },
                        body = new Body
                        {
                            bodyFormat = new BodyFormat
                            {
                                representation = "storage",
                                value = bodyHtml
                            }
                        },
                        version = new Version
                        {
                            number = 1
                        }
                    };

                    if (pr.ConfluenceId.HasValue)
                    {
                        confPage.id = pr.ConfluenceId.ToString()!;
                        var resultUpdated = UpdateConfluencePage(syncConfig.Url, accessToken, confPage).Result;
                    }
                    else
                    {
                        var confluenceId = CreateConfluencePage(syncConfig.Url, accessToken, confPage).Result;
                        pr.ConfluenceId = confluenceId;
                        pr.Execute(MeetingProtocolOperation.Save);
                    }
                },
            }.Register();

            new Execute(MeetingProtocolOperation.SendEmail)
            {
                CanExecute = (pr) => pr.Domain is Lite<ProjectEntity> ? (
                    pr.GeneratedFile == null ? ProtocolMessage.PleaseFirstGenerateTheReportFile.NiceToString() :
                         ((Lite<ProjectEntity>)pr.Domain).InDB(pr => pr.Mixin<ProjectProtocolMixin>().EmailTemplate!.MeetingProtocolInternalEmailTemplate == null || 
                            pr.Mixin<ProjectProtocolMixin>().EmailTemplate!.MeetingProtocolExternalEmailTemplate == null) ?
                            ProtocolMessage.ProjectEmailTemplateIsNotConfigured.NiceToString() : null) : 
                  ProjectMessage.NeedsAProject.NiceToString(),

                Execute = (pr, args) =>
                {
                    var user = UserEntity.Current.Retrieve();
                    if (user.Email == null)
                        throw new ApplicationException(ProtocolMessage.CurrentUserEmailIsEmpty.NiceToString());

                    var model = args.GetArg<ProtocolEmailRecipientsModel>();
                    using (AuthLogic.Disable())
                    using (SignumTokenCredentials.OverrideAuthenticationProvider(model.AccessToken))
                    {
                        var recipients = model.Participants.Where(p => p.Selected).ToList().Concat(model.Stakeholders.Where(s => s.Selected).ToList()).ToList();
                        var emailModel = new MeetingProtocolEmailModel(pr, recipients);

                        var template = model.EmailTemplateType == MeetingProtocolEmailTemplateType.Internal ?
                            ((Lite<Signum.Entities.Entity>)pr.Domain).InDB(pr => pr.Mixin<ProjectProtocolMixin>().EmailTemplate!.MeetingProtocolInternalEmailTemplate) :
                            ((Lite<Signum.Entities.Entity>)pr.Domain).InDB(pr => pr.Mixin<ProjectProtocolMixin>().EmailTemplate!.MeetingProtocolExternalEmailTemplate);
                        var emails = EmailTemplateLogic.CreateEmailMessage(template, pr, emailModel, CultureInfo.GetCultureInfo("de-DE")).ToList();
                        emails.ForEach(email =>
                        {
                            if (model.Text != null)
                                email.Body.Text = model.Text;

                            email.Attachments.AddRange(new EmailAttachmentEmbedded
                            {
                                File = new FilePathEmbedded(MeetingProtocolFileType.ReportFile, pr.GeneratedFile!)
                            });

                            pr.Attachments.ForEach(mpa => email.Attachments.AddRange(new EmailAttachmentEmbedded
                            {
                                File = new FilePathEmbedded(mpa.FileType, mpa)
                            }));

                            email.SendMail();
                        });
                    }
                },
            }.Register();

            new Execute(MeetingProtocolOperation.FixIndexes)
            {
                Execute = (pr, _) =>
                {
                    var mapping = pr.Agenda.Select((a, i) =>  new { from = a.Index, to = i + 1 }).ToDictionary(a => a.from, a => a.to);
                    
                    pr.Agenda.ForEach(a =>
                    {
                        a.Index = mapping[a.Index];
                        a.Updating = true;
                    });
                    pr.Save();
                    
                    pr.Agenda.ForEach(a => a.Updating = false);
                    pr.Save();

                    using (OperationLogic.AllowSave<ProtocolPointEntity>())
                    {
                        var list = pr.ProtocolPoints().ToList();
                        list.ForEach(a =>
                        {
                            a.AgendaIndex = mapping[a.AgendaIndex];
                            a.Updating = true;
                        });
                        list.SaveList();

                        list.ForEach(l => l.Updating = false);
                        list.SaveList();
                    }

                    ProtocolServer.NotifySignalRClientsReloadEntities(pr.ToLite().Key());
                },
            }.Register();

            new Execute(MeetingProtocolOperation.ImportFromExcel)
            {
                CanBeModified = true,
                Execute = (pr, args) =>
                {
                    var model = args.GetArg<ProtocolExcelImportModel>();
                    ImportFromExcel(pr, model);
                    ProtocolServer.NotifySignalRClientsReloadEntities(pr.ToLite().Key());
                },
            }.Register();

            new Delete(MeetingProtocolOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.ProtocolPoints().ToList().ForEach(pp => pp.Delete());
                    e.Delete();
                },
            }.Register();

            static AccessTokenEntity? GetAccessToken(MeetingProtocolEntity pr)
            {
                using (AuthLogic.Disable())
                    return Database.Query<AccessTokenEntity>().Where(a => (a.Project.Is(pr.Domain) || a.Project == null) && a.AccessTokenType.Is(AccessTokenProtocol.Confluence)).OrderBy(a => a.Project == null ? 1 : 0).FirstOrDefault();
            }
        }
    }

    public static void CreateResponsibleAlerts(this ProtocolPointEntity e, Lite<IDomainMember>? prevResponsible)
    {
        if (prevResponsible != null && (prevResponsible is Lite<MemberEntity> prevMember) && !prevResponsible.Is(e.Responsible))
            e.CreateAlert(ProtocolPointAlert.NoLongerAssignedToProtocolPoint, recipient: prevMember.InDB(m => m.User), groupTarget: (Lite<Signum.Entities.Entity>)e.Domain);

        if (e.Responsible != null && e.Responsible is Lite<MemberEntity> member && !e.Responsible.Is(prevResponsible))
            e.CreateAlert(ProtocolPointAlert.NewProtocolPointAssignedToYou, recipient: member.InDB(m => m.User), groupTarget: (Lite<Signum.Entities.Entity>)e.Domain);
    }

    private static string GetMeetingProtocolHtml(MeetingProtocolEntity pr)
    {
        QueryDescription qd = QueryLogic.Queries.QueryDescription(typeof(MeetingProtocolEntity));

        List<QueryToken> tokens = new List<QueryToken>();

        ProtocolTemplate.Value.FillQueryTokens(tokens);

        var columns = tokens.Distinct().Select(qt => new Signum.DynamicQuery.Column(qt, null)).ToList();

        var filters = new List<Filter> { new FilterCondition(QueryUtils.Parse("Entity", qd, 0), FilterOperation.EqualTo, pr.ToLite()) };

        var orders = new List<Order>();

        orders.Add(new Order(QueryUtils.Parse("Entity.Participants.Element.RowOrder", qd, SubTokensOptions.CanElement), OrderType.Ascending));
        orders.Add(new Order(QueryUtils.Parse("Entity.Agenda.Element.Index", qd, SubTokensOptions.CanElement), OrderType.Ascending));
        orders.Add(new Order(QueryUtils.Parse("Entity.ProtocolPoints.Element.Order", qd, SubTokensOptions.CanElement), OrderType.Ascending));


        var table = QueryLogic.Queries.ExecuteQuery(new QueryRequest
        {
            QueryName = qd.QueryName,
            Columns = columns,
            Pagination = new Pagination.All(),
            Filters = filters,
            Orders = orders,
        });

        var columnTokens = table.Columns.ToDictionary(a => a.Token);

        string html = ProtocolTemplate.Value.Print(new TextTemplateParameters(pr, CultureInfo.GetCultureInfo("de-DE"), new QueryContext(qd, table))
        {
            IsHtml = true,
            Model = new MeetingProtocolHtmlModel(pr),
        });

        return html;
    }

    private static async Task<int> CreateConfluencePage(string url, string token, ConfluencPage page)
    {
        using (HttpClient client = new HttpClient())
        {
            client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", $"Basic {token}");
            client.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "application/json");
            client.DefaultRequestHeaders.TryAddWithoutValidation("Content-Type", "application/json");
            client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

            var jsonConvert = JsonConvert.SerializeObject(page);

            StringContent content = new StringContent(jsonConvert, Encoding.UTF8, "application/json");

            var response = await client.PostAsync(url, content);
            response.EnsureSuccessStatusCode();

            var parameters = $"?spaceKey={page.space.key}&title={page.title.Replace(' ', '+')}&type=page&expand=body.storage,version";

            response = await client.GetAsync(url + parameters);
            response.EnsureSuccessStatusCode();

            var contents = await response.Content.ReadAsStringAsync();

            PageResult jsonObject = JsonConvert.DeserializeObject<PageResult>(contents)!;

            var id = jsonObject.results.First().id.ToInt();
            if (id == null)
                throw new ApplicationException("Invalid confluence Id");
            return id.Value;
        }
    }

    private static async Task<HttpStatusCode> UpdateConfluencePage(string url, string token, ConfluencPage page)
    {
        using (HttpClient client = new HttpClient())
        {
            client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", $"Basic {token}");
            client.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "application/json");

            if (url.EndsWith('/'))
                url = url.RemoveEnd(1);

            var response = await client.GetAsync($"{url}/{page.id}?spaceKey={page.space.key}&type=page&expand=body.storage,version");
            response.EnsureSuccessStatusCode();

            var result = await response.Content.ReadAsStringAsync();

            ConfluencPage resultPage = JsonConvert.DeserializeObject<ConfluencPage>(result)!;

            page.version = new Version { number = resultPage.version.number + 1 };

            var jsonConvert = JsonConvert.SerializeObject(page);
            StringContent content = new StringContent(jsonConvert, Encoding.UTF8, "application/json");

            response = await client.PutAsync($"{url}/{page.id}", content);
            response.EnsureSuccessStatusCode();

            return response.StatusCode;
        }

    }

    public static string? GetProtocolEmailBody(ProtocolEmailRecipientsModel model)
    {
        var project = ((Lite<ProjectEntity>)model.Protocol.InDB(p => p.Domain)).RetrieveFromCache();
        var template = model.EmailTemplateType == MeetingProtocolEmailTemplateType.Internal ?
            project.Mixin<ProjectProtocolMixin>().EmailTemplate!.MeetingProtocolInternalEmailTemplate :
            project.Mixin<ProjectProtocolMixin>().EmailTemplate!.MeetingProtocolExternalEmailTemplate;

        var protocol = model.Protocol.Retrieve();
        var user = UserEntity.Current.Retrieve();
        var emailModel = new MeetingProtocolEmailModel(protocol, [new ProjectEmailRecipientEmbedded { Name = user.ToString()!, Email = user.Email! }]);
        var emails = EmailTemplateLogic.CreateEmailMessage(template, protocol, emailModel, CultureInfo.GetCultureInfo("de-DE")).ToList();
        var text = emails.FirstOrDefault()?.Body.Text;
        return text;
    }

    public static void ImportFromExcel(MeetingProtocolEntity protocol, ProtocolExcelImportModel model)
    {
        using (var ms = new MemoryStream(model.File.BinaryFile))
        using (var document = SpreadsheetDocument.Open(ms, false))
        {
            WorkbookPart workbookPart = document.WorkbookPart!;

            WorksheetPart wsPart = document.GetWorksheetPartBySheetName("Header");

            var data = wsPart.Worksheet.Descendants<SpreadSheet.SheetData>().Single();

            var header = data.Descendants<SpreadSheet.Row>().ElementAt(1).Elements<SpreadSheet.Cell>().ToArray();

            if (header[0].CellValue != null)
                protocol.Title = document.GetCellValue(header[0]);

            if (header[1].CellValue != null)
                protocol.Date = DateTime.FromOADate(double.Parse(document.GetCellValue(header[1])!)).ToDateOnly();

            if (header[2].CellValue != null)
                protocol.StartTime = TimeOnly.FromDateTime(DateTime.FromOADate(double.Parse(document.GetCellValue(header[2])!)));

            if (header[3].CellValue != null)
                protocol.EndTime = TimeOnly.FromDateTime(DateTime.FromOADate(double.Parse(document.GetCellValue(header[3])!)));

            wsPart = document.GetWorksheetPartBySheetName("Participants");

            data = wsPart.Worksheet.Descendants<SpreadSheet.SheetData>().Single();

            var participants = data.Descendants<SpreadSheet.Row>().ToList();

            var internalMembersByAbb = Database.Query<MemberEntity>().Where(m => m.Domain.Is(model.Project) && m.Abbreviation != null && m.Abbreviation.HasText()).ToDictionary(m => m.Abbreviation!, m => m.ToLite());

            var externalMembersByAbb = Database.Query<ExternalMemberEntity>().Where(m => m.Domain.Is(model.Project) &&
                m.Abbreviation != null && m.Abbreviation.HasText()).ToDictionary(m => m.Abbreviation!, m => m.ToLite());

            for (int i = 2; i <= participants.Count; i++)
            {
                var participant = new ParticipantEmbedded();

                var memberCell = wsPart.CellByAddress($"A{i}");
                if (memberCell != null)
                {
                    var abb = document.GetCellValue(memberCell)!;
                    var intMember = internalMembersByAbb.TryGetC(abb);
                    if (intMember == null)
                    {
                        var extMember = externalMembersByAbb.TryGetC(abb);
                        if (extMember == null)
                            throw new ApplicationException(ProtocolMessage.The0IsNotDefinedAsInternalOrExternalProjectMember.NiceToString(abb));
                        participant.Member = extMember.Retrieve();
                    }
                    else
                    {
                        participant.Member = intMember.Retrieve();
                    }
                }

                var stateCell = wsPart.CellByAddress($"B{i}");
                if (stateCell != null)
                    participant.State = (ParticupantState)Enum.Parse(typeof(ParticupantState), document.GetCellValue(stateCell)!);

                protocol.Participants.Add(participant);
            }

            wsPart = document.GetWorksheetPartBySheetName("Agenda");

            data = wsPart.Worksheet.Descendants<SpreadSheet.SheetData>().Single();

            var agendaRows = data.Descendants<SpreadSheet.Row>().ToList();

            for (int i = 1; i < agendaRows.Count; i++)
            {
                var cells = agendaRows[i].Elements<SpreadSheet.Cell>().ToArray();

                if (cells[0].CellValue != null)
                {
                    protocol.Agenda.Add(new AgendaPointEmbedded
                    {
                        Index = int.Parse(document.GetCellValue(cells[0])!),
                        Description = document.GetCellValue(cells[1])!
                    });
                }
            }
            protocol.Save();

            wsPart = document.GetWorksheetPartBySheetName("ProtocolPoints");

            data = wsPart.Worksheet.Descendants<SpreadSheet.SheetData>().Single();

            var protocolPoints = data.Descendants<SpreadSheet.Row>().ToList();

            var decisionsDic = Database.Query<ProtocolPointDecisionEntity>().ToDictionary(d => d.Name, d => d.ToLite());

            var pointTypesDic = Database.Query<ProtocolPointTypeEntity>().ToDictionary(t => t.Name);

            var membersByAbb = Database.Query<MemberEntity>().Where(m => m.Domain.Is(model.Project) && m.Abbreviation != null && m.Abbreviation.HasText()).ToDictionary(m => m.Abbreviation!, m => m.ToLite());

            for (int i = 2; i <= protocolPoints.Count; i++)
            {
                var point = ProtocolPointFromMeetingProtocol(protocol);

                var decisionCell = wsPart.CellByAddress($"A{i}");
                if (decisionCell != null)
                    point.Decision = decisionsDic.GetOrThrow(document.GetCellValue(decisionCell)!);

                var isAllCell = wsPart.CellByAddress($"B{i}");
                if (isAllCell != null)
                    point.IsAll = bool.Parse(document.GetCellValue(isAllCell)!);

                if (!point.IsAll)
                {
                    var resCell = wsPart.CellByAddress($"C{i}");
                    if (resCell != null)
                        point.Responsible = membersByAbb.GetOrThrow(document.GetCellValue(resCell)!);
                }

                var indexCell = wsPart.CellByAddress($"D{i}");
                if (indexCell != null)
                    point.AgendaIndex = int.Parse(document.GetCellValue(indexCell)!);

                var descCell = wsPart.CellByAddress($"E{i}");
                if (descCell != null)
                    point.Description = document.GetCellValue(descCell)!;

                var typeCell = wsPart.CellByAddress($"F{i}");
                if (typeCell != null)
                    point.Type = pointTypesDic.GetOrThrow(document.GetCellValue(typeCell)!);

                var deadlineCell = wsPart.CellByAddress($"G{i}");
                if (deadlineCell != null)
                    point.Deadline = DateTime.FromOADate(double.Parse(document.GetCellValue(deadlineCell)!)).ToDateOnly();

                var stateCell = wsPart.CellByAddress($"H{i}");
                if (stateCell != null)
                {
                    var str = document.GetCellValue(stateCell)!;
                    point.State = (ProtocolPointState)Enum.Parse(typeof(ProtocolPointState), str.Replace(" ", ""), true);
                }
                point.Execute(ProtocolPointOperation.Save);
            }
        }
    }

    public static SpreadSheet.Cell? CellByAddress(this WorksheetPart worksheetPart, string cellAddress)
    {
        return worksheetPart.Worksheet.Descendants<SpreadSheet.Cell>().Where(c => c.CellReference == cellAddress).FirstOrDefault();
    }

    public class MeetingProtocolHtmlModel
    {
        public MeetingProtocolHtmlModel(MeetingProtocolEntity entity)
        {
            this.Entity = entity;
        }

        public MeetingProtocolEntity Entity { get; set; }

        public HtmlString TextToHtml(string text, TextTemplateParameters p)
        {
            return new HtmlString(text);
        }
    }
#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
    private class PageResult
    {
        public List<ConfluencPage> results { get; set; }
    }

    private class ConfluencPage
    {
        public string id { get; set; }

        public string title { get; set; }

        public string type { get; set; }

        public Space space { get; set; }

        public Ancestor[] ancestors { get; set; }

        public Body body { get; set; }

        public Version version { get; set; }
    }


    class Ancestor
    {
        public string id { get; set; }
    }

    class Version
    {
        public int number { get; set; }
    }

    class Body
    {
        [JsonProperty(PropertyName = "storage")]
        public BodyFormat bodyFormat { get; set; }
    }

    class Space
    {
        public string key { get; set; }
    }

    class BodyFormat
    {
        public string value { get; set; }

        //MORE in https://docs.atlassian.com/atlassian-confluence/5.8.8/com/atlassian/confluence/api/model/content/ContentRepresentation.html
        public string representation { get; set; }
    }
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

    public static async Task<List<OutlookEvent>> GetRangeEvents(DateOnly start, DateOnly end, string accessToken, CancellationToken token)
    {
        var config = ActiveDirectoryConfig;

        GraphServiceClient graphClient = new GraphServiceClient(new AccessTokenCredential(accessToken));

        if (UserADMixin.CurrentOID == null)
            throw new InvalidOperationException("Current user has no OID");

        //var user = await graphClient.Me.Request().GetAsync();

        var result = await graphClient.Me.Calendar.CalendarView.GetAsync(a =>
        {
            a.QueryParameters.StartDateTime = ((DateTimeOffset)start.ToDateTime()).ToString("u").TrimEnd('Z');
            a.QueryParameters.EndDateTime = ((DateTimeOffset)end.AddDays(1).ToDateTime()).ToString("u").TrimEnd('Z');
            a.QueryParameters.Top = 1000;
        });

        return result!.Value!.Select(a => new OutlookEvent
        {
            Id = a.Id!,
            IsFullDay = a.IsAllDay ?? false,
            SeriesMasterId = a.SeriesMasterId,
            ICalUId = a.ICalUId,
            Subject = a.Subject!,
            WebLink = a.WebLink!,
            Start = a.Start.ToDateTime(),
            End = a.End.ToDateTime(),
            IsCancelled = a.IsCancelled,
            Attendees = a.Attendees!.Select(a => new EventAttendee { EmailAddress = a.EmailAddress!.Address!, Name = a.EmailAddress!.Name! }).ToList(),
        }).ToList();
    }
}

public class MeetingProtocolEmailModel : EmailModel<MeetingProtocolEntity>
{

    public MList<ProjectEmailRecipientEmbedded> Recipients { get; set; }

    public MeetingProtocolEmailModel(MeetingProtocolEntity entity, List<ProjectEmailRecipientEmbedded> recipients) : base(entity)
    {
        Recipients = new MList<ProjectEmailRecipientEmbedded>(recipients);
    }

    public override EmailOwnerData? GetFrom()
    {
        return UserEntity.Current.Retrieve().EmailOwnerData;
    }

    public override List<EmailOwnerRecipientData> GetRecipients()
    {
        return Recipients.Select(r =>
        {
            var od = new EmailOwnerData
            {
                Email = r.Email,
                DisplayName = r.Name,
            };
            var eord = new EmailOwnerRecipientData(od);
            eord.Kind = EmailRecipientKind.To;
            return eord;
        }).ToList();
    }

}

public class MeetingProtocolWordModel : WordModel<MeetingProtocolEntity>
{
    public List<string> ProtocolPointTypesLegend { get; }

    public MeetingProtocolWordModel(MeetingProtocolEntity e) : base(e)
    {
        this.ProtocolPointTypesLegend = Database.Query<ProtocolPointTypeEntity>().OrderBy(a => a.Abbreviation).Select(a => $"{a.Abbreviation} = {a.Name}").ToList();
    }


    public static IEnumerable<OpenXmlElement> HtmlToWord(string html, WordTemplateParameters p)
    {
        return HtmlToWordConverter.HtmlToWord(html, p);
    }
}
