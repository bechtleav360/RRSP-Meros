using Meros.Project;
using Meros.Project.Customers;
using Meros.Project.Orders;
using Meros.Protocol;
using Signum.Authorization;
using Signum.Authorization.ActiveDirectory;
using Signum.Authorization.ActiveDirectory.Azure;
using Signum.Files;
using Signum.Mailing;
using Signum.Mailing.Templates;
using Signum.UserQueries;
using Signum.Word;
using System.Globalization;


namespace Meros.ProjectStatusReport;
public static class ProjectStatusReportLogic
{
    static Func<Lite<WordTemplateEntity>?> getDefaultReportTemplate = null!;
    public static Lite<WordTemplateEntity>? defaultReportTemplate
    {
        get { return getDefaultReportTemplate(); }
    }

    [AutoExpressionField]
    public static decimal? Remained(this ConsumedCostStatisticsEmbedded e) => As.Expression(() => e.MaxCost - e.ConsumedCost);

    [AutoExpressionField]
    public static ProjectStatusReportEntity? LastProjectStatusReport(this ProjectEntity e) => As.Expression(() =>
        Database.Query<ProjectStatusReportEntity>().Where(psr => psr.Project.Is(e) && psr.IsLast).FirstOrDefault());

    [AutoExpressionField]
    public static decimal ProgressFromLast(this ProjectStatusReportEntity e) =>
        As.Expression(() => e.OverallProgress.Progress - e.LastOverallProgress.Progress);

    [AutoExpressionField]
    public static ProjectStatusReportTemplateEntity? ReportTemplate(this ProjectStatusReportEntity e) =>
        As.Expression(() => Database.Query<ProjectStatusReportTemplateEntity>()
            .Where(pt => pt.Project.Is(e.Project) && (pt.Customer == null || pt.Customer.Is(e.Customer)))
            .OrderByDescending(pt => pt.Customer)
            .FirstOrDefault());

    [AutoExpressionField]
    public static IQueryable<OrderPositionEntity> OrderPositions(this ProjectStatusReportEntity e) =>
        As.Expression(() => Database.Query<OrderPositionEntity>()
        .Where(a => a.Order.Entity.Projects.Contains(e.Project) && a.Order.Entity.Customer.Is(e.Customer) && a.State == OrderPositionState.Active));


    [AutoExpressionField]
    public static IQueryable<ProjectStatusReportEntity> StatusReports(this ProjectEntity e) =>
        As.Expression(() => Database.Query<ProjectStatusReportEntity>().Where(a => a.Project.Is(e)));

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm projectStatusReportFolder, Func<Lite<WordTemplateEntity>?> getDefaultReportTemplateConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(ProjectProjectStatusReportMixin));

            MixinDeclarations.AssertDeclared(typeof(UserQueryEntity), typeof(UserQueryMixin));

            getDefaultReportTemplate = getDefaultReportTemplateConfig;

            sb.Include<ProjectStatusReportEntity>()
                .WithUniqueIndex(a => new { a.Project, a.ReportDate })
                .WithUniqueIndex(a => new { a.Project }, a => a.IsLast == true)
                .WithExpressionTo(psr => psr.OrderPositions())
                .WithExpressionFrom((ProjectEntity prj) => prj.StatusReports())
                .WithExpressionFrom((ProjectEntity m) => m.LastProjectStatusReport())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Customer,
                    e.Project,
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

            sb.Schema.EntityEvents<ProjectStatusReportEntity>().PreUnsafeDelete += query =>
            {
                var pairs = query.Select(psr => new { psr.Project, psr.Customer }).Distinct().ToList();

                return new Disposable(() =>
                {
                    foreach (var item in pairs)
                    {
                        FixIsLast(item.Project, item.Customer);
                    }
                });
            };

            sb.Include<ProjectStatusReportTemplateEntity>()
                .WithSave(ProjectStatusReportTemplateOperation.Save)
                .WithDelete(ProjectStatusReportTemplateOperation.Delete)
                .WithUniqueIndex(t => new { t.Project, t.Customer })
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Project,
                    e.Customer,
                    e.Template
                });

            ProjectStatusReportGraph.Register();

            EmailModelLogic.RegisterEmailModel<ProjectStatusReportEmailModel>(null);

            QueryLogic.Expressions.Register((ProjectStatusReportEntity e) => e.ProgressFromLast(), ProjectStatusReportMessage.ProgressFromLast);
            QueryLogic.Expressions.Register((ProjectStatusReportEntity e) => e.ReportTemplate(), ProjectMessage.ReportTemplate);
            QueryLogic.Expressions.Register((ConsumedCostStatisticsEmbedded e) => e.Remained());

            FileTypeLogic.Register(ProjectStatusReportFileType.ProjectStatusReport, projectStatusReportFolder);

            PermissionLogic.RegisterTypes(typeof(SpecialUserQueryPermission));

            new Graph<MeetingProtocolEntity>.Execute(ProjectStatusReportOperation.AddProjectStatusReport)
            {
                CanBeModified = true,
                CanExecute = e =>
                {
                    if(e.Project is Lite<ProjectEntity> prj)
                    {
                        var psr = prj.RetrieveFromCache().LastProjectStatusReport();
                        if (psr == null)
                            return ProjectStatusReportMessage.ThereIsNotAnyProjectStatusReportForThisProject.NiceToString();
                        if (psr.GeneratedFile == null)
                            return ProjectStatusReportMessage.TheProjectStatusReportFileIsNotGenerated.NiceToString();
                        return null;
                    }
                    return ProjectMessage.NeedsAProject.NiceToString();
                },

                Execute = (e, _) =>
                {
                    var psr = ((Lite<ProjectEntity>)e.Project).RetrieveFromCache().LastProjectStatusReport();
                    if (psr == null || psr.GeneratedFile == null)
                        throw new InvalidOperationException(ProjectStatusReportMessage.TheProjectStatusReportFileIsNotGenerated.NiceToString());

                    e.Attachments.Add(new FilePathEmbedded(ProjectStatusReportFileType.ProjectStatusReport, psr.GeneratedFile));
                },
            }.Register();
        }
    }

    internal static void FixIsLast(Lite<ProjectEntity> proj, Lite<CustomerEntity>? customer)
    {
        var query = Database.Query<ProjectStatusReportEntity>()
            .Where(a => a.Project.Is(proj) && a.Customer.Is(customer));

        query.Where(a => query.Any(b => a.ReportDate < b.ReportDate))
            .UnsafeUpdate(a => a.IsLast, a => false);

        query.Where(a => !query.Any(b => a.ReportDate < b.ReportDate))
            .UnsafeUpdate(a => a.IsLast, a => true);
    }

    internal static void FixIsLastEntity(ProjectStatusReportEntity e)
    {
        var query = Database.Query<ProjectStatusReportEntity>()
        .Where(a => a.Project.Is(e.Project) && a.Customer.Is(e.Customer));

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

                Database.Query<ProjectStatusReportEntity>()
                .Where(a => !a.Is(e) && a.Project.Is(e.Project) && a.Customer.Is(oldCustomer))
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

public class ProjectStatusReportGraph : Graph<ProjectStatusReportEntity>
{
    public static void Register()
    {
        new ConstructFrom<ProjectEntity>(ProjectStatusReportOperation.NewStatusReportFromProject)
        {
            Construct = (proj, args) =>
            {
                var customer = args.TryGetArgC<Lite<CustomerEntity>>();

                var last = Database.Query<ProjectStatusReportEntity>()
                .Where(a => a.Project.Is(proj) && a.Customer.Is(customer))
                .OrderByDescending(a => a.ReportDate)
                .FirstOrDefault();

                if (last != null)
                    return last.ConstructFrom(ProjectStatusReportOperation.Clone);

                return new ProjectStatusReportEntity
                {
                    Project = proj.ToLite(),
                    Customer = customer,
                    ReportDate = Clock.Today,
                    LastOverallProgress = new ProjectOverallProgressEmbedded() { Status = ProjectProgressType.Ok, Progress = 0, Comment = "-" },
                    OverallProgress = new ProjectOverallProgressEmbedded() { Status = ProjectProgressType.Ok, Progress = 0, Comment = "" },
                    Budget = new ProjectProgressStatusEmbedded(),
                    Scope = new ProjectProgressStatusEmbedded(),
                    TimeLine = new ProjectProgressStatusEmbedded(),
                    Resources = new ProjectProgressStatusEmbedded(),
                    RisksAndIssues = new ProjectProgressStatusEmbedded(),
                    Dependencies = new ProjectProgressStatusEmbedded(),
                };
            }
        }.Register();

        new ConstructFrom<ProjectStatusReportEntity>(ProjectStatusReportOperation.Clone)
        {
            Construct = (e, _) => new ProjectStatusReportEntity
            {
                ReportDate = Clock.Today,
                Project = e.Project,
                Customer = e.Customer,
                LastOverallProgress = new ProjectOverallProgressEmbedded { Status = e.OverallProgress.Status, Progress = e.OverallProgress.Progress, Comment = e.OverallProgress.Comment },
                OverallProgress = new ProjectOverallProgressEmbedded { Status = e.OverallProgress.Status, Progress = e.OverallProgress.Progress, Comment = e.OverallProgress.Comment },
                ConsumedTime = new ConsumedTimeStatisticsEmbedded(),
                ConsumedCost = new ConsumedCostStatisticsEmbedded(),
                Budget = new ProjectProgressStatusEmbedded { LastStatus = e.Budget.Status, Status = e.Budget.Status, Comment = e.Budget.Comment },
                Scope = new ProjectProgressStatusEmbedded { LastStatus = e.Scope.Status, Status = e.Scope.Status, Comment = e.Scope.Comment },
                TimeLine = new ProjectProgressStatusEmbedded { LastStatus = e.TimeLine.Status, Status = e.TimeLine.Status, Comment = e.TimeLine.Comment },
                Resources = new ProjectProgressStatusEmbedded { LastStatus = e.Resources.Status, Status = e.Resources.Status, Comment = e.Resources.Comment },
                RisksAndIssues = new ProjectProgressStatusEmbedded { LastStatus = e.RisksAndIssues.Status, Status = e.RisksAndIssues.Status, Comment = e.RisksAndIssues.Comment },
                Dependencies = new ProjectProgressStatusEmbedded { LastStatus = e.Dependencies.Status, Status = e.Dependencies.Status, Comment = e.Dependencies.Comment },

                TopRisksAndIssues = e.TopRisksAndIssues.Select(a => new RiskOrIssueEmbedded { Type = a.Type, RiskOrIssue = a.RiskOrIssue, MitigationMeasure = a.MitigationMeasure }).ToMList(),
                RecentMilestones = e.RecentMilestones.Select(a => new MilestoneEmbedded { Milestone = a.Milestone, TargetDate = a.TargetDate, ActualDate = a.ActualDate }).ToMList(),
                LastImportantActivities = e.NextImportantActivities.Select(a => new CompletedActivityEmbedded { Activity = a.Activity, CompletedOn = a.TargetDate ?? Clock.Today }).ToMList(),
                PendingDecisions = e.PendingDecisions.Select(a => new PendingDecisionEmbedded { Description = a.Description, Responsible = a.Responsible, Comment = a.Comment, Date = a.Date }).ToMList(),
            },
        }.Register();

        new Execute(ProjectStatusReportOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) =>
            {
                if (e.IsNew)
                {
                    CalculateTimeAndCost(e);
                }

                ProjectStatusReportLogic.FixIsLastEntity(e);
            },
        }.Register();

        new Execute(ProjectStatusReportOperation.RecalculateTimeAndCost)
        {
            Execute = (e, _) =>
            {
                CalculateTimeAndCost(e);
            },
        }.Register();

        new Execute(ProjectStatusReportOperation.Generate)
        {
            Execute = (psr, _) =>
            {
                var tempate = psr.ReportTemplate()?.Template ?? ProjectStatusReportLogic.defaultReportTemplate ?? throw new InvalidOperationException(ProjectStatusReportMessage.ProjectStatusReportTemplateNotFound.NiceToString());

                var file = tempate.CreateReportFileContent(psr);
                psr.GeneratedFile = new FilePathEmbedded(ProjectStatusReportFileType.ProjectStatusReport, file.FileName, file.Bytes);
                psr.Save();
            },
        }.Register();

        new Execute(ProjectStatusReportOperation.SendEmail)
        {
            CanExecute = (sr) => sr.GeneratedFile == null ? ProjectStatusReportMessage.PleaseFirstGenerateTheReportFile.NiceToString() :
                 sr.Project.InDB(pr => pr.Mixin<ProjectProjectStatusReportMixin>().StatusReportEmailTemplate == null) ? ProjectStatusReportMessage.ProjectStatusReportEmailTemplateIsNotConfigured.NiceToString() : null,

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
                    var template = sr.Project.InDB(sr => sr.Mixin<ProjectProjectStatusReportMixin>().StatusReportEmailTemplate);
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

        new Delete(ProjectStatusReportOperation.Delete)
        {
            Delete = (e, _) =>
            {
                e.Delete();
            },
        }.Register();
    }

    private static void CalculateTimeAndCost(ProjectStatusReportEntity e)
    {
        var result = Database.Query<OrderPositionEntity>()
        .Where(ope => ope.Order.Entity.Projects.Contains(e.Project) && ope.Order.Entity.Customer.Is(e.Customer) && ope.State == OrderPositionState.Active &&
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

public class ProjectStatusReportEmailModel : EmailModel<ProjectStatusReportEntity>
{

    public MList<ProjectEmailRecipientEmbedded> Recipients { get; set; }
    public ProjectStatusReportEmailModel(ProjectStatusReportEntity entity, List<ProjectEmailRecipientEmbedded> recipients) : base(entity)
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
