using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Drawing;
using DocumentFormat.OpenXml.EMMA;
using DocumentFormat.OpenXml.Wordprocessing;
using Meros.Project;
using Meros.Project.Customers;
using Meros.Project.Orders;
using Meros.Tasks;
using Meros.WorkLogs;
using Meros.WorkLogs.Documents;
using Meros.WorkLogs.Scripts;
using Microsoft.Graph.Education.Classes.Item.Assignments.Item.Submissions.Item.Return;
using Microsoft.Graph.Models.CallRecords;
using Microsoft.Graph.Models.IdentityGovernance;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Authorization.ActiveDirectory.Azure;
using Signum.Files;
using Signum.Mailing;
using Signum.Mailing.Templates;
using Signum.Word;
using System.Globalization;

namespace Meros.Investment;

public static class InvestmentLogic
{
    static Func<Lite<UserEntity>?> getInvestmentApprover = null!;
    public static Lite<UserEntity>? InvestmentApprover 
    {
        get { return getInvestmentApprover(); }
    }

    static Func<Lite<UserEntity>?> getHRSupervisor = null!;
    public static Lite<UserEntity>? HRSupervisor
    {
        get { return getHRSupervisor(); }
    }

    static Func<Lite<CustomerEntity>?> getInternalProjectCustomer = null!;
    public static Lite<CustomerEntity>? InternalProjectCustomer
    {
        get { return getInternalProjectCustomer(); }
    }

    static Func<decimal?> getPricePerHour = null!;
    public static decimal? PricePerHour
    {
        get { return getPricePerHour(); }
    }

    [AutoExpressionField]
    public static string InvestId(this InvestmentEntity e) => As.Expression(() => "I" + e.Id.ToString("D6"));
    
    [AutoExpressionField]
    public static InvestmentEntity? Next(this InvestmentEntity e) =>
        As.Expression(() => Database.Query<InvestmentEntity>().FirstOrDefault(a => a.Previous.Is(e)));

    [AutoExpressionField]
    public static int Year(this InvestmentEntity e) => As.Expression(() => e.PlannedEndDate.Year);

    [AutoExpressionField]
    public static IQueryable<OrderPositionEntity> OrderPositions(this InvestmentEntity e) =>
        As.Expression(() => Database.Query<OrderPositionEntity>().Where(op => op.Mixin<OrderPositionInvestmentMixin>().Investment.Is(e)));

    [AutoExpressionField]
    public static decimal TotalDays(this InvestmentEntity e) => As.Expression(() => (decimal)e.TotalHours / 8);

    [AutoExpressionField]
    public static decimal Used(this InvestmentEntity e) =>
        As.Expression(() => e.OrderPositions().Sum(op => op.TotalMaxTime) ?? 0);

    [AutoExpressionField]
    public static decimal Consumed(this InvestmentEntity e) =>
        As.Expression(() => e.OrderPositions().Sum(op => op.ConsumedTime()));

    public static void Start(SchemaBuilder sb, 
        Func<Lite<UserEntity>?> getInvestmentApproverConfig, 
        Func<Lite<UserEntity>?> getHRSupervisorConfig,
        Func<Lite<CustomerEntity>?> getInternalProjectCustomerConfig,
        Func<decimal?> getPricePerHourConfig,
        IFileTypeAlgorithm investmentAttachmentFolder,
        IFileTypeAlgorithm investmentReportFileFolder)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(OrderPositionEntity), typeof(OrderPositionInvestmentMixin));

            getInvestmentApprover = getInvestmentApproverConfig;
            getHRSupervisor = getHRSupervisorConfig;
            getInternalProjectCustomer = getInternalProjectCustomerConfig;
            getPricePerHour = getPricePerHourConfig;

            sb.Include<InvestmentEntity>()
                .WithExpressionTo(e => e.OrderPositions())
                .WithQuery(() => DynamicQueryCore.Auto(
                    from e in Database.Query<InvestmentEntity>()
                    select new
                {
                    Entity = e,
                    e.Id,
                    InvestId = e.InvestId(),
                    e.Title,
                    e.State,
                    Year = e.Year(),
                    e.TotalHours,
                    e.Description,
                    e.Requester,
                    e.Approver,
                    e.Project,
                 }).ColumnDisplayName(a => a.Year, () => InvestmentMessage.Year.NiceToString())
                   .ColumnDisplayName(a => a.InvestId, () => InvestmentMessage.InvestId.NiceToString()));
               
            QueryLogic.Expressions.Register((InvestmentEntity i) => i.Next(), InvestmentMessage.Next.NiceToString);

            QueryLogic.Expressions.Register((InvestmentEntity i) => i.Year(), InvestmentMessage.Year.NiceToString).ForceFormat = "D";
            QueryLogic.Expressions.Register((InvestmentEntity i) => i.Used(), InvestmentMessage.Used.NiceToString).Do(ei => {ei.ForceUnit = "hrs"; ei.ForceFormat = "N0";});
            QueryLogic.Expressions.Register((InvestmentEntity i) => i.Consumed(), InvestmentMessage.Consumed.NiceToString).Do(ei => { ei.ForceUnit = "hrs"; ei.ForceFormat = "N0"; });
            QueryLogic.Expressions.Register((InvestmentEntity i) => i.InvestId(), InvestmentMessage.InvestId.NiceToString);
            QueryLogic.Expressions.Register((InvestmentEntity i) => i.TotalDays(), InvestmentMessage.TotalDays.NiceToString);

            InvestmentGraph.Register();

            AlertLogic.RegisterAlertType(InvestmentAlert.InvestmentSent, InvestmentAlertMessage.TargetHasBeenSentForApproval);
            AlertLogic.RegisterAlertType(InvestmentAlert.InvestmentApproved, InvestmentAlertMessage.TargetApprovedBy0);
            AlertLogic.RegisterAlertType(InvestmentAlert.InvestmentRejected, InvestmentAlertMessage.TargetRejectedBy0);

            FileTypeLogic.Register(InvestmentFileType.Attachment, investmentAttachmentFolder);

            FileTypeLogic.Register(InvestmentFileType.ReportFile, investmentReportFileFolder);

            WordModelLogic.RegisterWordModel<InvestmentWordModel>(null);

            Validator.PropertyValidator((OrderPositionEntity op) => op.AvoidBookingOverLimit).StaticPropertyValidation += (op, pi) =>
            {
                if (op.Type.Type == OrderPositionType.Productive && op.State != OrderPositionState.Closed)
                {
                    if (!op.AvoidBookingOverLimit)
                        return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());
                }

                return null;
            };

            Validator.PropertyValidator((OrderPositionEntity op) => op.BookableFrom).StaticPropertyValidation += (op, pi) =>
            {
                if (op.Type.Type == OrderPositionType.Productive && op.State != OrderPositionState.Closed)
                {
                    var investment = op.Mixin<OrderPositionInvestmentMixin>().Investment?.Retrieve();
                    if (investment != null && op.BookableFrom != null && (op.BookableFrom < investment.PlannedStartDate || op.BookableFrom > investment.PlannedEndDate))
                        return InvestmentMessage.BookableFromDoesntMatchWithInvestmentPlannedDuration.NiceToString();
                }

                return null;
            };

            Validator.PropertyValidator((OrderPositionEntity op) => op.BookableTo).StaticPropertyValidation += (op, pi) =>
            {
                if (op.Type.Type == OrderPositionType.Productive && op.State != OrderPositionState.Closed)
                {
                    var investment = op.Mixin<OrderPositionInvestmentMixin>().Investment?.Retrieve();
                    if (investment != null && op.BookableTo != null && (op.BookableTo < investment.PlannedStartDate || op.BookableTo > investment.PlannedEndDate))
                        return InvestmentMessage.BookableToDoesntMatchWithInvestmentPlannedDuration.NiceToString();
                }

                return null;
            };

            Validator.PropertyValidator((WorkLogEntity wl) => wl.Date).StaticPropertyValidation += (wl, pi) =>
            {
                using (AuthLogic.Disable())
                {
                    var orderPosition = wl.Billable?.OrderPosition.Retrieve();
                    if (orderPosition != null && orderPosition.Type.Type == OrderPositionType.Productive)
                    {
                        var investment = orderPosition.Mixin<OrderPositionInvestmentMixin>().Investment?.Retrieve();
                        if (investment != null && (wl.Date < investment.PlannedStartDate || wl.Date > investment.PlannedEndDate))
                            return InvestmentMessage.TheOrderPositionBookableDurationIsFrom0To1Contact2.NiceToString(investment.PlannedStartDate.ToString(), investment.PlannedEndDate.ToString(), orderPosition.Responsible);
                    }
                }
                return null;
            };

            EmailModelLogic.RegisterEmailModel<InvestmentRequestEmailModel>(() => new EmailTemplateEntity
            {
                DisableAuthorization = true,
                MessageFormat = EmailMessageFormat.HtmlComplex,

                Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
                {
                    Text = $@"
<p>Guten Tag Herr Maierhofer, guten Tag Herr Kusel,</p>
<br />
<p>es wurde ein neuer Investitionsantrag für eine interne Investition von @[Requester] gestellt.</p>
<p>•	Der Titel der Investition lautet: @[Title]</p>
<p>•	Der Gesamtaufwand beträgt: @[Entity.TotalHours] hrs</p>
<p>•	Startdatum der Investition: @[Entity.PlannedStartDate]</p>
<p>•	Enddatum der Investition: @[Entity.PlannedEndDate]</p>

<p>Bitte prüfen Sie die Investition unter folgendem Link: <a href=""https://work.av360.org/view/investment/@[Entity.Id]/"">Investition</a></p>
",
                    Subject = "Investitionsantrag @[InvestId] von @[Requester]: @[Title]",
                }).ToMList()
            });

            EmailModelLogic.RegisterEmailModel<InvestmentApproveEmailModel>(() => new EmailTemplateEntity
            {
                DisableAuthorization = true,
                MessageFormat = EmailMessageFormat.HtmlComplex,

                Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
                {
                    Text = $@"
<p>Guten Tag @[Requester],</p>
<br />
<p>ihre Investition mit dem Titel ""@[Title]"" wurde genehmigt.</p>
<p>Bitte wenden Sie sich an die zuständigen Personen in der Administration, um ein neues Projekt zu erstellen oder die Investition einem bestehenden Projekt zuweisen zu lassen.</p>
<p>Den Link zum Antrag und zur weiteren Bearbeitung finden Sie hier: <a href=""https://work.av360.org/view/investment/@[Entity.Id]/"">Investition</a></p>
",
                    Subject = "Investitionsantrag @[InvestId] von @[Requester]: @[Title]",
                }).ToMList()
            });

            EmailModelLogic.RegisterEmailModel<InvestmentRejectEmailModel>(() => new EmailTemplateEntity
            {
                DisableAuthorization = true,
                MessageFormat = EmailMessageFormat.HtmlComplex,

                Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
                {
                    Text = $@"
<p>Guten Tag @[Requester],</p>
<br />
<p>ihre Investition mit dem Titel ""@[Title]"" wurde abgelehnt.</p>
<p>Es wurde folgende Begründung der Ablehnung angegeben:</p>
<p style=""background-color:lightgray; margin:1rem; padding:2rem"" >@[Entity.RejectComment]</p>
<p>Sollten Sie ihre Investition überarbeiten wollen, finden Sie den Antrag unter folgendem Link: <a href=""""https://work.av360.org/view/investment/@[Entity.Id]/"""">Investition</a></p>
<p>Sollte keine Überarbeitung erfolgen, sind keine weiteren Schritte nötig.</p>
",
                    Subject = "Investitionsantrag @[InvestId] von @[Requester]: @[Title]",
                }).ToMList()
            });
        }
    }

    public class InvestmentGraph : Graph<InvestmentEntity, InvestmentState>
    {
        public static void Register()
        {
            GetState = f => f.State;

            new Construct(InvestmentOperation.Create)
            {
                ToStates = { InvestmentState.Draft },
                Construct = (_) => new InvestmentEntity
                { 
                    RequestDate = Clock.Now.ToDateOnly(),
                    Requester = UserEntity.Current,
                    State = InvestmentState.Draft,
                    PlannedStartDate = Clock.Now.ToDateOnly(),
                    PlannedEndDate = Clock.Now.AddYears(1).YearStart().AddDays(-1).ToDateOnly(),
                },
            }.Register();

            new ConstructFrom<InvestmentEntity>(InvestmentOperation.Clone)
            {
                CanConstruct = e => e.Project != null ? null : InvestmentMessage.InvestmentHasNotAssignedToAnyProject.NiceToString(),
                ToStates = { InvestmentState.Draft },
                Construct = (e, _) => new InvestmentEntity
                {
                    RequestDate = Clock.Now.ToDateOnly(),
                    PlannedStartDate = Clock.Now.ToDateOnly(),
                    PlannedEndDate = Clock.Now.AddYears(1).YearStart().AddDays(-1).ToDateOnly(),
                    Requester = UserEntity.Current,
                    State = InvestmentState.Draft,
                    Title = "Clone of " + e.Title,
                    ProjectName = e.ProjectName,
                    Description = e.Description,
                    Members = e.Members.ToMList(),
                    Previous = e.ToLite(),
                    Project = e.Project
                },
            }.Register();

            new Execute(InvestmentOperation.Save)
            {
                FromStates = { InvestmentState.Draft, InvestmentState.Rejected, InvestmentState.Generated },
                ToStates = { InvestmentState.Draft },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    e.State = InvestmentState.Draft;
                    e.GeneratedFile = null;
                },
            }.Register();

            new Execute(InvestmentOperation.Generate)
            {
                FromStates = { InvestmentState.Draft, InvestmentState.Rejected },
                ToStates = { InvestmentState.Generated },
                Execute = (e, _) =>
                {
                    e.State = InvestmentState.Generated;
                    var model = new InvestmentWordModel(e);

                    var template = WordTemplateLogic.TemplatesByEntityType.Value.GetOrThrow(e.GetType(), InvestmentMessage.InvestmentTemplateIsNotCreated.NiceToString()).First();

                    var file = model.CreateReportFileContent();
                    e.GeneratedFile = new FilePathEmbedded(InvestmentFileType.ReportFile, file.FileName, file.Bytes);
                    e.Save();
                },
            }.Register();

            new Execute(InvestmentOperation.RequestToApprove)
            {
                FromStates = { InvestmentState.Generated},
                ToStates = { InvestmentState.Requested},
                Execute = (e, _) => 
                {
                    if (InvestmentApprover == null)
                        throw new InvalidOperationException(InvestmentMessage.InvestmentApproverIsNotConfigured.NiceToString());

                    if (HRSupervisor == null)
                        throw new InvalidOperationException(InvestmentMessage.HRSupervisorIsNotConfigured.NiceToString());

                    e.State = InvestmentState.Requested;
                    e.CreateAlert(InvestmentAlert.InvestmentSent, recipient: InvestmentApprover);
                    e.CreateAlert(InvestmentAlert.InvestmentSent, recipient: HRSupervisor);

                    using (AuthLogic.Disable())
                    {
                        var recipients = new List<EmailRecipientEmbedded>
                        {
                            new EmailRecipientEmbedded { Kind = EmailRecipientKind.To, EmailOwner = InvestmentApprover, EmailAddress = InvestmentApprover.Retrieve().Email!},
                            new EmailRecipientEmbedded { Kind = EmailRecipientKind.To, EmailOwner = HRSupervisor, EmailAddress = HRSupervisor.Retrieve().Email!},
                            new EmailRecipientEmbedded { Kind = EmailRecipientKind.Cc, EmailOwner = e.Requester, EmailAddress = e.Requester.Retrieve().Email! }
                        };

                        var emailModel = new InvestmentRequestEmailModel(e, recipients);

                        var emails = emailModel.CreateEmailMessage(CultureInfo.GetCultureInfo("de-DE")).ToList();

                        emails.ForEach(email =>
                        {
                            email.Attachments.AddRange(new EmailAttachmentEmbedded
                            {
                                File = new FilePathEmbedded(InvestmentFileType.ReportFile, e.GeneratedFile!)
                            });

                            e.Attachments.ForEach(mpa => email.Attachments.AddRange(new EmailAttachmentEmbedded
                            {
                                File = new FilePathEmbedded(mpa.FileType, mpa)
                            }));

                            email.SendMail();
                        });
                    }
                },
            }.Register();

            new Execute(InvestmentOperation.Approve)
            {
                FromStates = { InvestmentState.Requested},
                ToStates = { InvestmentState.Approved},
                Execute = (e, _) =>
                {
                    if (InvestmentApprover == null)
                        throw new InvalidOperationException(InvestmentMessage.InvestmentApproverIsNotConfigured.NiceToString());

                    if (HRSupervisor == null)
                        throw new InvalidOperationException(InvestmentMessage.HRSupervisorIsNotConfigured.NiceToString());

                    e.RejectComment = null;
                    e.State = InvestmentState.Approved;
                    e.Approver = UserEntity.Current;
                    e.CreateAlert(InvestmentAlert.InvestmentApproved, recipient: e.Requester, textArguments: new[] { UserEntity.Current.ToString() });
                    e.Save();

                    using (AuthLogic.Disable())
                    {
                        var recipients = new List<EmailRecipientEmbedded>
                        {
                            new EmailRecipientEmbedded { Kind = EmailRecipientKind.To, EmailOwner = e.Requester, EmailAddress = e.Requester.Retrieve().Email! },
                            new EmailRecipientEmbedded { Kind = EmailRecipientKind.Cc, EmailOwner = InvestmentApprover, EmailAddress = InvestmentApprover.Retrieve().Email!},
                            new EmailRecipientEmbedded { Kind = EmailRecipientKind.Cc, EmailOwner = HRSupervisor, EmailAddress = HRSupervisor.Retrieve().Email!},
                        };

                        var emailModel = new InvestmentApproveEmailModel(e, recipients);

                        var emails = emailModel.CreateEmailMessage(CultureInfo.GetCultureInfo("de-DE")).ToList();

                        emails.ForEach(email =>
                        {
                            email.SendMail();
                        });
                    }

                },
            }.Register();

            new Execute(InvestmentOperation.Reject)
            {
                FromStates = { InvestmentState.Requested },
                ToStates = { InvestmentState.Rejected},
                Execute = (e, args) =>
                {
                    if (InvestmentApprover == null)
                        throw new InvalidOperationException(InvestmentMessage.InvestmentApproverIsNotConfigured.NiceToString());

                    if (HRSupervisor == null)
                        throw new InvalidOperationException(InvestmentMessage.HRSupervisorIsNotConfigured.NiceToString());

                    e.RejectComment = args.GetArg<string>();
                    e.State = InvestmentState.Rejected;
                    e.Approver = UserEntity.Current;
                    e.CreateAlert(InvestmentAlert.InvestmentRejected, recipient: e.Requester, textArguments: [UserEntity.Current.ToString()]);
                    e.Save();

                    using (AuthLogic.Disable())
                    {
                        var recipiants = new List<EmailRecipientEmbedded>
                        {
                            new EmailRecipientEmbedded { Kind = EmailRecipientKind.To, EmailOwner = e.Requester, EmailAddress = e.Requester.Retrieve().Email! },
                            new EmailRecipientEmbedded { Kind = EmailRecipientKind.Cc, EmailOwner = InvestmentApprover, EmailAddress = InvestmentApprover.Retrieve().Email!},
                            new EmailRecipientEmbedded { Kind = EmailRecipientKind.Cc, EmailOwner = HRSupervisor, EmailAddress = HRSupervisor.Retrieve().Email!},
                        };

                        var emailModel = new InvestmentRejectEmailModel(e, recipiants);

                        var emails = emailModel.CreateEmailMessage(CultureInfo.GetCultureInfo("de-DE")).ToList();

                        emails.ForEach(email =>
                        {
                            email.SendMail();
                        });
                    }
                },
            }.Register();

            new Execute(InvestmentOperation.Archive)
            {
                FromStates = { InvestmentState.Rejected},
                ToStates = { InvestmentState.Archived},
                Execute = (e, _) =>
                {
                    e.State = InvestmentState.Archived;
                },
            }.Register();

            new Execute(InvestmentOperation.AssignToProject)
            {
                FromStates = { InvestmentState.Approved },
                ToStates = { InvestmentState.Approved },
                CanExecute = e => e.Project != null ? InvestmentMessage.AlreadyAssigned.NiceToString() : null,
                Execute = (e, args) =>
                {
                    var project = args.TryGetArgC<Lite<ProjectEntity>>() ?? throw new InvalidOperationException(InvestmentMessage.ProjectIsNotSelected.NiceToString());
                    e.Project = project;
                },
            }.Register();

            new Execute(InvestmentOperation.CreateNewProjectAndOrderProject)
            {
                FromStates = { InvestmentState.Approved },
                ToStates = { InvestmentState.Approved },
                CanExecute = e => e.Project != null ? InvestmentMessage.AlreadyAssigned.NiceToString() : null,
                Execute = (e, args) =>
                {
                    if (e.ProjectManager == null)
                        throw new InvalidOperationException(InvestmentMessage.ProjectManagerIsNotDefined.NiceToString());

                    if (InternalProjectCustomer == null)
                        throw new InvalidOperationException(InvestmentMessage.InternalProjectCustomerIsNotDefinedInConfiguration.NiceToString());

                    if (PricePerHour == null)
                        throw new InvalidOperationException(InvestmentMessage.PricePerHourIsNotDefinedInConfiguration.NiceToString());

                    var model = args.GetArg<InternalProjectModel>();

                    var project = new ProjectEntity
                    {
                        Name = e.ProjectName ?? e.Title,
                        Description = e.Description,
                        ProjectManager = e.ProjectManager,
                        IsInternalProject = true,
                        PlannedStartDate = e.PlannedStartDate,
                        PlannedEndDate = e.PlannedEndDate,
                    };
                    project.Mixin<ProjectTaskMixin>().ProjectPrefix = "TFS";
                    project.Mixin<ProjectTaskMixin>().WorkLogCommentMandatory = true;

                    project.Execute(ProjectOperation.Save);

                    new ProjectMemberEntity
                    {
                        Project = project.ToLite(),
                        User = e.ProjectManager,
                        ProjectAccess = ProjectAccessType.Admin,
                    }.Execute(ProjectMemberOperation.Save);

                    if (!e.ProjectManager.Is(UserEntity.Current))
                        project.CreateAlert(ProjectAlert.AddedAsMemberOfProject, recipient: e.ProjectManager, groupTarget: project.ToLite());

                    e.Members.Where(m => !m.Is(e.ProjectManager)).Select(m => new ProjectMemberEntity
                    {
                        Project = project.ToLite(),
                        User = m,
                        ProjectAccess = ProjectAccessType.Read,
                    }).BulkInsert();

                    e.Members.ForEach(m => 
                    {
                        if (!m.Is(UserEntity.Current))
                            project.CreateAlert(ProjectAlert.AddedAsMemberOfProject, recipient: m, groupTarget: project.ToLite());
                    });

                    var billingScript = new BillingScriptEntity
                    {
                        Project = project.ToLite(),
                    };

                    var column = new ColumnEntity
                    {
                        Name = "To Do",
                        Project = project.ToLite(),
                    }.Execute(ColumnOperation.Save);

                    var column2 = new ColumnEntity
                    {
                        Name = "Done",
                        Project = project.ToLite(),
                        ArchiveTasksOlderThan = 10,
                    }.Execute(ColumnOperation.Save);

                    new BoardEntity
                    {
                        Name = "Board",
                        Project = project.ToLite(),
                        Columns = new List<Lite<ColumnEntity>> { column.ToLite(), column2.ToLite() }.ToMList(),
                    }.Execute(BoardOperation.Save);

                    var order = new OrderProjectEntity
                    {
                        Customer = InternalProjectCustomer,
                        NavisionOrderNumber = e.InvestId(),
                        OrderDesignation = e.Title,
                        SignatureEmailReceiver = model.SignatureEmailReceiver,                        
                        TimeCategories = { new OrderTimeCategoryEntity() { Name = "Normal", IsDefault = true } }
                    };
                    order.Mixin<OrderDocumentMixin>().WordTemplate = model.DLNTemplate;
                    order.Projects.Add(project.ToLite());
                    order.Execute(OrderProjectOperation.Save);
                    order.Execute(OrderProjectOperation.Activate);

                    var op = new OrderPositionEntity
                    {
                        Order = order.ToLite(),
                        Role = model.Role,
                        OrderReference = model.OrderReference,
                        TotalMaxTime = e.TotalHours,
                        PricePerHour = PricePerHour,
                        Type = Database.Query<BillingTypeEntity>().SingleEx(opt => opt.Type == OrderPositionType.EBOF),
                        AvoidBookingOverLimit = true,
                        Responsible = e.ProjectManager,
                        BookableFrom = e.PlannedStartDate,
                        BookableTo = e.PlannedEndDate,
                    };
                    op.Mixin<OrderPositionInvestmentMixin>().Investment = e.ToLite();
                    op.Execute(OrderPositionOperation.Save);

                    var title = $"{order.NavisionOrderNumber} - {op.Role} - {op.OrderReference}".Trim();

                    var task = column.ConstructFrom(TaskOperation.CreateTaskFromColumn, title).Execute(TaskOperation.Save);

                    billingScript.BillingRules.Add(new BillingRuleEntity
                    {
                        IfTask = task.ToLite(),
                        ThenBehaviour = BillableBehaviour.Workable,
                        ThenOrderPosition = op.ToLite()
                    });                           

                    billingScript.Execute(BillingScriptOperation.Save);
                    e.Project = project.ToLite();
                    e.OrderProject = order.ToLite();
                    e.Save();
                },
            }.Register();

            new Execute(InvestmentOperation.CreateNewOrderProject)
            {
                FromStates = { InvestmentState.Approved },
                ToStates = { InvestmentState.Approved },
                CanExecute = e => e.Project == null ? InvestmentMessage.ProjectIsNotSelected.NiceToString() : 
                    e.OrderProject != null ? InvestmentMessage.AlreadyAssigned.NiceToString() : null,
                Execute = (e, args) =>
                {
                    if (InternalProjectCustomer == null)
                        throw new InvalidOperationException(InvestmentMessage.InternalProjectCustomerIsNotDefinedInConfiguration.NiceToString());

                    if (PricePerHour == null)
                        throw new InvalidOperationException(InvestmentMessage.PricePerHourIsNotDefinedInConfiguration.NiceToString());

                    var model = args.GetArg<InternalProjectModel>();

                    var order = new OrderProjectEntity
                    {
                        Customer = InternalProjectCustomer,
                        NavisionOrderNumber = e.InvestId(),
                        OrderDesignation = e.Title,
                        SignatureEmailReceiver = model.SignatureEmailReceiver,
                        TimeCategories = { new OrderTimeCategoryEntity() { Name = "Normal", IsDefault = true } }
                    };
                    order.Mixin<OrderDocumentMixin>().WordTemplate = model.DLNTemplate;
                    order.Projects.Add(e.Project!);
                    order.Execute(OrderProjectOperation.Save);
                    order.Execute(OrderProjectOperation.Activate);

                    var op = new OrderPositionEntity
                    {
                        Order = order.ToLite(),
                        Role = model.Role,
                        OrderReference = model.OrderReference,
                        TotalMaxTime = e.TotalHours,
                        PricePerHour = PricePerHour,
                        Type = Database.Query<BillingTypeEntity>().SingleEx(opt => opt.Type == OrderPositionType.EBOF),
                        AvoidBookingOverLimit = true,
                        Responsible = e.ProjectManager,
                        BookableFrom = e.PlannedStartDate,
                        BookableTo = e.PlannedEndDate,
                    };
                    op.Mixin<OrderPositionInvestmentMixin>().Investment = e.ToLite();
                    op.Execute(OrderPositionOperation.Save);

                    e.OrderProject = order.ToLite();
                    e.Save();
                },
            }.Register();

            new Delete(InvestmentOperation.Delete)
            {
                FromStates = { InvestmentState.Draft, InvestmentState.Generated, InvestmentState.Rejected, InvestmentState.Requested, InvestmentState.Approved, InvestmentState.Archived},
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}

public class InvestmentRequestEmailModel : EmailModel<InvestmentEntity>
{
    public List<EmailRecipientEmbedded> Recipients { get; set; }

    public InvestmentRequestEmailModel(InvestmentEntity entity, List<EmailRecipientEmbedded> recipients) : base(entity)
    {
        Recipients = recipients;
    }
    public override List<EmailOwnerRecipientData> GetRecipients()
    {
        return Recipients.Select(r =>
        {
            var od = new EmailOwnerData
            {
                Email = r.EmailAddress,
                DisplayName = r.DisplayName,
            };
            var eord = new EmailOwnerRecipientData(od);
            eord.Kind = r.Kind;
            return eord;
        }).ToList();
    }
}

public class InvestmentApproveEmailModel : EmailModel<InvestmentEntity>
{
    public List<EmailRecipientEmbedded> Recipients { get; set; }

    public InvestmentApproveEmailModel(InvestmentEntity entity, List<EmailRecipientEmbedded> recipients) : base(entity)
    {
        Recipients = recipients;
    }
    public override List<EmailOwnerRecipientData> GetRecipients()
    {
        return Recipients.Select(r =>
        {
            var od = new EmailOwnerData
            {
                Email = r.EmailAddress,
                DisplayName = r.DisplayName,
            };
            var eord = new EmailOwnerRecipientData(od);
            eord.Kind = r.Kind;
            return eord;
        }).ToList();
    }
}

public class InvestmentRejectEmailModel : EmailModel<InvestmentEntity>
{
    public List<EmailRecipientEmbedded> Recipients { get; set; }

    public InvestmentRejectEmailModel(InvestmentEntity entity, List<EmailRecipientEmbedded> recipients) : base(entity)
    {
        Recipients = recipients;
    }
    public override List<EmailOwnerRecipientData> GetRecipients()
    {
        return Recipients.Select(r =>
        {
            var od = new EmailOwnerData
            {
                Email = r.EmailAddress,
                DisplayName = r.DisplayName,
            };
            var eord = new EmailOwnerRecipientData(od);
            eord.Kind = r.Kind;
            return eord;
        }).ToList();
    }
}

public class InvestmentWordModel : WordModel<InvestmentEntity>
{
    public InvestmentWordModel(InvestmentEntity e) : base(e)
    {
    }

    public static IEnumerable<OpenXmlElement> HtmlToWord(string html, WordTemplateParameters p)
    {
        return HtmlToWordConverter.HtmlToWord(html, p);
    }
}
