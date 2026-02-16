using Meros.Project;
using Meros.Project.Customers;
using Meros.Project.Orders;
using Meros.Project.Portfolio;
using Meros.Protocol;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Authorization.AzureAD;
using Signum.Files;
using Signum.Mailing;
using Signum.Mailing.Templates;
using Signum.UserQueries;
using Signum.Utilities.Reflection;
using Signum.Word;
using System.Globalization;


namespace Meros.StatusReport;

public static class StatusReportLogic
{
    static Func<Lite<WordTemplateEntity>?> getDefaultReportTemplate = null!;
    public static Lite<WordTemplateEntity>? defaultReportTemplate
    {
        get { return getDefaultReportTemplate(); }
    }

    [AutoExpressionField]
    public static decimal? Remained(this ConsumedCostStatisticsEmbedded e) => As.Expression(() => e.MaxCost - e.ConsumedCost);

    [AutoExpressionField]
    public static int Projects(this StatusReportEntity entity) => As.Expression(() => entity.ProjectStatusReports.Count);

    [AutoExpressionField]
    public static StatusReportEntity? LastStatusReport(this IDomainEntity e) => As.Expression(() =>
        Database.Query<StatusReportEntity>().Where(psr => psr.Domain.Is(e) && psr.IsLast).FirstOrDefault());

    [AutoExpressionField]
    public static decimal Progress(this IDomainEntity e) =>
        As.Expression(() => (e.LastStatusReport() != null ? e.LastStatusReport()!.OverallProgress.Progress : 0));

    [AutoExpressionField]
    public static decimal Budget(this IDomainEntity e) =>
        As.Expression(() => (e.LastStatusReport() != null && e.LastStatusReport()!.ConsumedCost != null && e.LastStatusReport()!.ConsumedCost!.MaxCost != null ?  (decimal)e.LastStatusReport()!.ConsumedCost!.MaxCost! : 0));

    [AutoExpressionField]
    public static decimal ProgressFromLast(this StatusReportEntity e) =>
        As.Expression(() => e.OverallProgress.Progress - e.LastOverallProgress.Progress);

    [AutoExpressionField]
    public static StatusReportTemplateEntity? ReportTemplate(this StatusReportEntity e) =>
        As.Expression(() => Database.Query<StatusReportTemplateEntity>()
            .Where(pt => pt.Domain.Is(e.Domain) && (pt.Customer == null || pt.Customer.Is(e.Customer)))
            .OrderByDescending(pt => pt.Customer)
            .FirstOrDefault());

    [AutoExpressionField]
    public static IQueryable<OrderPositionEntity> OrderPositions(this StatusReportEntity e) =>
        As.Expression(() => Database.Query<OrderPositionEntity>()
        .Where(a => a.Order.Entity.Domains.Contains(e.Domain) && a.Order.Entity.Customer.Is(e.Customer) && a.State == OrderPositionState.Active));


    [AutoExpressionField]
    public static IQueryable<StatusReportEntity> StatusReports(this IDomainEntity e) =>
        As.Expression(() => Database.Query<StatusReportEntity>().Where(a => a.Domain.Is(e)));

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm projectStatusReportFolder, Func<Lite<WordTemplateEntity>?> getDefaultReportTemplateConfig)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        foreach (var type in sb.Schema.FindImplementations((StatusReportEntity e) => e.Domain).Types)
            MixinDeclarations.AssertDeclared(type, typeof(DomainStatusReportMixin));

        MixinDeclarations.AssertDeclared(typeof(UserQueryEntity), typeof(UserQueryMixin));
        MixinDeclarations.AssertDeclared(typeof(DomainRoleEntity), typeof(DomainRoleStatusReportMixin));

        getDefaultReportTemplate = getDefaultReportTemplateConfig;

        sb.Include<StatusReportEntity>()
            .WithUniqueIndex(a => new { a.Domain, a.ReportDate })
            .WithUniqueIndex(a => new { a.Domain }, a => a.IsLast == true)
            .WithExpressionFrom((IDomainEntity prj) => prj.StatusReports())
            .WithExpressionFrom((IDomainEntity m) => m.LastStatusReport(), () => StatusReportMessage.LastStatusReport.NiceToString())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Customer,
                e.Domain,
                e.ReportDate,
                e.OverallProgress,
                e.ConsumedTime,
                e.ConsumedCost,
                e.Budget,
                e.Scope,
                e.TimeLine,
                e.Resources,
                e.RisksAndIssues,
                e.Dependencies
            });

        sb.Schema.WhenIncluded<OrderPositionEntity>(() =>
        {
            QueryLogic.Expressions.Register((StatusReportEntity psr) => psr.OrderPositions(), () => typeof(OrderPositionEntity).NicePluralName());
        });


        sb.Schema.EntityEvents<StatusReportEntity>().PreUnsafeDelete += query =>
        {
            var pairs = query.Select(psr => new { psr.Domain, psr.Customer }).Distinct().ToList();

            return new Disposable(() =>
            {
                foreach (var item in pairs)
                {
                    FixIsLast(item.Domain, item.Customer);
                }
            });
        };

        QueryLogic.Expressions.Register((StatusReportEntity sr) => sr.Projects(), () => typeof(ProjectEntity).NicePluralName());

        sb.Include<StatusReportTemplateEntity>()
            .WithSave(StatusReportTemplateOperation.Save)
            .WithDelete(StatusReportTemplateOperation.Delete)
            .WithUniqueIndex(t => new { t.Domain, t.Customer })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Domain,
                e.Customer,
                e.Template
            });

        ProjectStatusReportGraph.Register();

        EmailModelLogic.RegisterEmailModel<ProjectStatusReportEmailModel>(null);

        QueryLogic.Expressions.Register((StatusReportEntity e) => e.ProgressFromLast(), StatusReportMessage.ProgressFromLast);
        QueryLogic.Expressions.Register((StatusReportEntity e) => e.ReportTemplate(), ProjectMessage.ReportTemplate);
        QueryLogic.Expressions.Register((ConsumedCostStatisticsEmbedded e) => e.Remained());
        QueryLogic.Expressions.Register((IDomainEntity d) => d.Progress(), StatusReportMessage.Progress).Do(p => p.ForceFormat = "p");
        QueryLogic.Expressions.Register((IDomainEntity d) => d.Budget(), StatusReportMessage.Budget).Do(p => p.ForceUnit = "€");

        AlertLogic.RegisterAlertType(StatusReportAlert.NewStatusReportIsCreated, StatusReportAlertMessage.NewStatusReportForTargetIsAvailable);

        FileTypeLogic.Register(ProjectStatusReportFileType.ProjectStatusReport, projectStatusReportFolder);

        PermissionLogic.RegisterTypes(typeof(SpecialUserQueryPermission));

        new Graph<MeetingProtocolEntity>.Execute(StatusReportOperation.AddStatusReport)
        {
            CanBeModified = true,
            CanExecute = e =>
            {
                if (e.Domain is Lite<ProjectEntity> prj)
                {
                    var psr = prj.RetrieveFromCache().LastStatusReport();
                    if (psr == null)
                        return StatusReportMessage.ThereIsNotAnyProjectStatusReportForThisProject.NiceToString();
                    if (psr.GeneratedFile == null)
                        return StatusReportMessage.TheStatusReportFileIsNotGenerated.NiceToString();
                    return null;
                }
                return ProjectMessage.NeedsAProject.NiceToString();
            },

            Execute = (e, _) =>
            {
                var psr = ((Lite<ProjectEntity>)e.Domain).RetrieveFromCache().LastStatusReport();
                if (psr == null || psr.GeneratedFile == null)
                    throw new InvalidOperationException(StatusReportMessage.TheStatusReportFileIsNotGenerated.NiceToString());

                e.Attachments.Add(new FilePathEmbedded(ProjectStatusReportFileType.ProjectStatusReport, psr.GeneratedFile));
            },
        }.Register();

        DomainRoleLogic.RegisterModuleName(typeof(StatusReportLogic), () => typeof(StatusReportEntity).NicePluralName());

        DomainRoleLogic.RegisterDomain<StatusReportEntity>(sr => sr.Domain, compile: true);
        DomainRoleLogic.RegisterDomain<StatusReportTemplateEntity>(srt => srt.Domain);
        DomainRoleLogic.RegisterDomainByAutoParents<StatusReportEntity>(sr => sr.Domain, compile: true);
    }


    internal static void FixIsLast(Lite<IDomainEntity> domain, Lite<Entity>? customer)
    {
        var query = Database.Query<StatusReportEntity>()
            .Where(a => a.Domain.Is(domain) && a.Customer.Is(customer));

        query.Where(a => query.Any(b => a.ReportDate < b.ReportDate))
            .UnsafeUpdate(a => a.IsLast, a => false);

        query.Where(a => !query.Any(b => a.ReportDate < b.ReportDate))
            .UnsafeUpdate(a => a.IsLast, a => true);
    }

    internal static void FixIsLastEntity(StatusReportEntity e)
    {
        var query = Database.Query<StatusReportEntity>()
        .Where(a => a.Domain.Is(e.Domain) && a.Customer.Is(e.Customer));

        if (e.IsNew)
        {
            e.SetReadonly(a => a.IsLast, !query.Any(a => e.ReportDate < a.ReportDate));

            if (e.IsLast)
                query.UnsafeUpdate(a => a.IsLast, a => false);

            e.Save();
        }
        else
        {
            var oldCustomer = e.InDB(a => a.Customer);

            if (!oldCustomer.Is(e.Customer) && e.IsLast)
            {
                e.SetReadonly(a => a.IsLast, false);
                e.Save();

                Database.Query<StatusReportEntity>()
                .Where(a => !a.Is(e) && a.Domain.Is(e.Domain) && a.Customer.Is(oldCustomer))
                .OrderByDescending(a => a.ReportDate)
                .Take(1)
                .UnsafeUpdate(a => a.IsLast, a => true);
            }

            var isLast = !query.Any(a => !a.Is(e) && e.ReportDate < a.ReportDate);

            if (isLast != e.IsLast)
            {
                if (isLast)
                {
                    query.UnsafeUpdate(a => a.IsLast, a => false);
                }

                e.SetReadonly(_ => _.IsLast, isLast);
                e.Save();

                if (!isLast)
                {
                    query.OrderByDescending(a => a.ReportDate)
                    .Take(1)
                    .UnsafeUpdate(a => a.IsLast, a => true);
                }
            }
        }
    }

}

public class ProjectStatusReportGraph : Graph<StatusReportEntity>
{
    public static void Register()
    {
        new ConstructFrom<IDomainEntity>(StatusReportOperation.NewStatusReport)
        {
            CanConstruct = e => PropertyRoute.Construct((StatusReportEntity r) => r.Domain).GetImplementations().Types.Contains(e.GetType()) ? null : DomainRoleMessage.NotSupportedFor0.NiceToString(e.GetType().NiceName()),
            Construct = (domain, args) =>
            {
                var customer = args.TryGetArgC<Lite<CustomerEntity>>();

                var last = Database.Query<StatusReportEntity>()
                .Where(a => a.Domain.Is(domain) && a.Customer.Is(customer))
                .OrderByDescending(a => a.ReportDate)
                .FirstOrDefault();

                if (last != null)
                    return last.ConstructFrom(StatusReportOperation.Clone);

                return new StatusReportEntity
                {
                    Domain = domain.ToLite(),
                    Customer = customer,
                    ReportDate = Clock.Today,
                    LastOverallProgress = new ProjectOverallProgressEmbedded() { Status = ProgressType.Ok, Progress = 0, Comment = "-" },
                    OverallProgress = new ProjectOverallProgressEmbedded() { Status = ProgressType.Ok, Progress = 0, Comment = "" },
                    ConsumedTime = new ConsumedTimeStatisticsEmbedded(),
                    Budget = new ProjectProgressStatusEmbedded(),
                    Scope = new ProjectProgressStatusEmbedded(),
                    TimeLine = new ProjectProgressStatusEmbedded(),
                    Resources = new ProjectProgressStatusEmbedded(),
                    RisksAndIssues = new ProjectProgressStatusEmbedded(),
                    Dependencies = new ProjectProgressStatusEmbedded(),
                };
            }
        }.Register();

        new ConstructFrom<StatusReportEntity>(StatusReportOperation.Clone)
        {
            Construct = (e, _) => new StatusReportEntity
            {
                ReportDate = Clock.Today,
                Domain = e.Domain,
                Customer = e.Customer,
                LastOverallProgress = e.OverallProgress.Clone(),
                OverallProgress = e.OverallProgress.Clone(),
                ConsumedTime = e.ConsumedTime.Clone(),
                ConsumedCost = e.ConsumedCost?.Clone(),
                Budget = e.Budget.Clone(),
                Scope = e.Scope.Clone(),
                TimeLine = e.TimeLine.Clone(),
                Resources = e.Resources.Clone(),
                RisksAndIssues = e.RisksAndIssues.Clone(),
                Dependencies = e.Dependencies.Clone(),
                TopRisksAndIssues = e.TopRisksAndIssues.Select(a => a.Clone()).ToMList(),
                RecentMilestones = e.RecentMilestones.Select(a => a.Clone()).ToMList(),

                LastImportantActivities = e.NextImportantActivities.Select(a => new CompletedActivityEmbedded { Activity = a.Activity, CompletedOn = a.TargetDate ?? Clock.Today }).ToMList(),
                PendingDecisions = e.PendingDecisions.Select(a => a.Clone()).ToMList(),
            },
        }.Register();

        new Execute(StatusReportOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) =>
            {
                if (e.IsNew)
                {
                    CalculateTimeAndCost(e);
                    e.Save();

                    using (AuthLogic.Disable())
                    {
                        var parents = e.Domain.ReportingParents().ToList();
                        if (e.Domain.Parent() != null)
                            parents.Add(e.Domain.Parent()!);
                        var members = Database.Query<MemberEntity>()
                            .Where(m => parents.Contains(m.Domain) && m.Role.Entity.Mixin<DomainRoleStatusReportMixin>().AlertForNewChildStatusReport)
                            .Select(m => m.User).ToList();

                        foreach (var member in members)
                            e.CreateAlert(StatusReportAlert.NewStatusReportIsCreated, recipient: member);
                    }
                }

                StatusReportLogic.FixIsLastEntity(e);
            },
        }.Register();

        new Execute(StatusReportOperation.RecalculateTimeAndCost)
        {
            Execute = (e, _) =>
            {
                CalculateTimeAndCost(e);
            },
        }.Register();

        new Execute(StatusReportOperation.GenerateFile)
        {
            Execute = (psr, _) =>
            {
                var tempate = psr.ReportTemplate()?.Template ?? StatusReportLogic.defaultReportTemplate ?? throw new InvalidOperationException(StatusReportMessage.StatusReportTemplateNotFound.NiceToString());

                var file = tempate.CreateReportFileContent(psr);
                psr.GeneratedFile = new FilePathEmbedded(ProjectStatusReportFileType.ProjectStatusReport, file.FileName, file.Bytes);
                psr.Save();
            },
        }.Register();

        new Execute(StatusReportOperation.SendEmail)
        {
            CanExecute = (sr) => sr.GeneratedFile == null ? StatusReportMessage.PleaseFirstGenerateTheReportFile.NiceToString() :
                 ((Lite<Entity>)sr.Domain).InDB(pr => pr.Mixin<DomainStatusReportMixin>().StatusReportEmailTemplate == null) ? StatusReportMessage.StatusReportEmailTemplateIsNotConfigured.NiceToString() : null,

            Execute = (sr, args) =>
            {
                var user = UserEntity.Current.Retrieve();
                if (user.Email == null)
                    throw new ApplicationException(ProjectMessage.CurrentUserEmailIsEmpty.NiceToString());

                var model = args.GetArg<StakeholderEmailRecipientsModel>();

                using (AuthLogic.Disable())
                using (SignumTokenCredentials.OverrideAuthenticationProvider(model.AccessToken))
                {
                    var recipients = model.Stakeholders.Where(s => s.Selected).ToList();
                    var emailModel = new ProjectStatusReportEmailModel(sr, recipients);
                    var template = ((Lite<Entity>)sr.Domain).InDB(sr => sr.Mixin<DomainStatusReportMixin>().StatusReportEmailTemplate);
                    var emails = EmailTemplateLogic.CreateEmailMessage(template!, sr, emailModel, CultureInfo.GetCultureInfo("de-DE")).ToList();
                    emails.ForEach(email =>
                    {
                        email.Attachments.AddRange(new EmailAttachmentEmbedded
                        {
                            File = new FilePathEmbedded(ProjectStatusReportFileType.ProjectStatusReport, sr.GeneratedFile!)
                        });

                        emailModel.SendMail();
                    });
                }
            },
        }.Register();

        new Execute(StatusReportOperation.ExportToExcel)
        {
            Execute = (sr, args) =>
            {
            },
        }.Register();

        new Delete(StatusReportOperation.Delete)
        {
            Delete = (e, _) =>
            {
                e.Delete();
            },
        }.Register();
    }

    private static void CalculateTimeAndCost(StatusReportEntity e)
    {
        if (Schema.Current.Tables.ContainsKey(typeof(OrderPositionEntity)))
        {

            var result = Database.Query<OrderPositionEntity>()
            .Where(ope => ope.Order.Entity.Domains.Contains(e.Domain) && ope.Order.Entity.Customer.Is(e.Customer) && ope.State == OrderPositionState.Active &&
                (e.IncludeNonBillableOrderPositions || ope.Type.Type == OrderPositionType.Billable))
            .Select(ope => new
            {
                Lite = ope.ToLite(),
                ope.TotalMaxTime,
                ConsumedTime = ope.ConsumedTime(),
                BilledTime = ope.BilledTime(),
                ope.PricePerHour,
            });

            e.ConsumedTime = new ConsumedTimeStatisticsEmbedded
            {
                MaxTime = result.Sum(a => a.TotalMaxTime ?? a.ConsumedTime),
                ConsumedTime = result.Sum(a => a.ConsumedTime),
                BilledTime = result.Sum(a => a.BilledTime),
            };

            e.ConsumedCost = result.Any(a => a.PricePerHour == null) ? null : new ConsumedCostStatisticsEmbedded
            {
                MaxCost = result.Sum(a => (a.TotalMaxTime ?? a.ConsumedTime) * a.PricePerHour!.Value),
                ConsumedCost = result.Sum(a => a.ConsumedTime * a.PricePerHour!.Value),
                BilledCost = result.Sum(a => a.BilledTime * a.PricePerHour!.Value),
            };
        }
    }
}

public class ProjectStatusReportEmailModel : EmailModel<StatusReportEntity>
{

    public MList<ProjectEmailRecipientEmbedded> Recipients { get; set; }
    public ProjectStatusReportEmailModel(StatusReportEntity entity, List<ProjectEmailRecipientEmbedded> recipients) : base(entity)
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
