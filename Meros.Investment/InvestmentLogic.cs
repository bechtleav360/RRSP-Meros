using DocumentFormat.OpenXml.Drawing;
using DocumentFormat.OpenXml.EMMA;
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

namespace Meros.Investment;

public static class InvestmentLogic
{
    static Func<Lite<UserEntity>?> getInvestmentApprover = null!;
    public static Lite<UserEntity>? InvestmentApprover 
    {
        get { return getInvestmentApprover(); }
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
    public static decimal Used(this InvestmentEntity e) =>
        As.Expression(() => e.OrderPositions().Sum(op => op.TotalMaxTime) ?? 0);

    [AutoExpressionField]
    public static decimal Consumed(this InvestmentEntity e) =>
        As.Expression(() => e.OrderPositions().Sum(op => op.ConsumedTime()));

    public static void Start(SchemaBuilder sb, Func<Lite<UserEntity>?> getInvestmentApproverConfig, 
        Func<Lite<CustomerEntity>?> getInternalProjectCustomerConfig,
        Func<decimal?> getPricePerHourConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(OrderPositionEntity), typeof(OrderPositionInvestmentMixin));

            getInvestmentApprover = getInvestmentApproverConfig;
            getInternalProjectCustomer = getInternalProjectCustomerConfig;
            getPricePerHour = getPricePerHourConfig;

            sb.Include<InvestmentEntity>()
                .WithExpressionTo(e => e.OrderPositions())
                .WithQuery(() => DynamicQueryCore.Auto(
                    from e in Database.Query<InvestmentEntity>()
                    select new
                {
                    Entity = e,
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

            InvestmentGraph.Register();

            AlertLogic.RegisterAlertType(InvestmentAlert.InvestmentSent, InvestmentAlertMessage.TargetHasBeenSentForApproval);
            AlertLogic.RegisterAlertType(InvestmentAlert.InvestmentApproved, InvestmentAlertMessage.TargetApprovedBy0);
            AlertLogic.RegisterAlertType(InvestmentAlert.InvestmentRejected, InvestmentAlertMessage.TargetRejectedBy0);

            Validator.PropertyValidator((OrderPositionEntity op) => op.Projects).StaticPropertyValidation += (op, pi) =>
            {
                if (op.Type == OrderPositionType.Productive)
                {
                    if (op.Projects.Count == 0)
                        return InvestmentMessage.ProjectIsNotSelected.NiceToString();

                    if (op.Projects.Count > 1)
                        return InvestmentMessage.MoreThanOneProjectIsSelected.NiceToString();
                }
                
                return null;
            };

            Validator.PropertyValidator((OrderPositionEntity op) => op.AvoidBookingOverLimit).StaticPropertyValidation += (op, pi) =>
            {
                if (op.Type == OrderPositionType.Productive)
                {
                    if (!op.AvoidBookingOverLimit)
                        return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());
                }

                return null;
            };

            Validator.PropertyValidator((OrderPositionEntity op) => op.BookableFrom).StaticPropertyValidation += (op, pi) =>
            {
                if (op.Type == OrderPositionType.Productive)
                {
                    var investment = op.Mixin<OrderPositionInvestmentMixin>().Investment?.Retrieve();
                    if (investment != null && op.BookableFrom != null && (op.BookableFrom < investment.PlannedStartDate || op.BookableFrom > investment.PlannedEndDate))
                        return InvestmentMessage.BookableFromDoesntMatchWithInvestmentPlannedDuration.NiceToString();
                }

                return null;
            };

            Validator.PropertyValidator((OrderPositionEntity op) => op.BookableTo).StaticPropertyValidation += (op, pi) =>
            {
                if (op.Type == OrderPositionType.Productive)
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
                    if (orderPosition != null && orderPosition.Type == OrderPositionType.Productive)
                    {
                        var investment = orderPosition.Mixin<OrderPositionInvestmentMixin>().Investment?.Retrieve();
                        if (investment != null && (wl.Date < investment.PlannedStartDate || wl.Date > investment.PlannedEndDate))
                            return InvestmentMessage.TheOrderPositionBookableDurationIsFrom0To1Contact2.NiceToString(investment.PlannedStartDate.ToString(), investment.PlannedEndDate.ToString(), orderPosition.Responsible);
                    }
                }
                return null;
            };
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
                FromStates = { InvestmentState.Draft, InvestmentState.Rejected },
                ToStates = { InvestmentState.Draft },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    e.State = InvestmentState.Draft;
                },
            }.Register();

            new Execute(InvestmentOperation.RequestToApprove)
            {
                FromStates = { InvestmentState.Draft},
                ToStates = { InvestmentState.Requested},
                Execute = (e, _) => 
                {
                    if (InvestmentApprover == null)
                        throw new InvalidOperationException(InvestmentMessage.InvestmentApproverIsNotConfigured.NiceToString());
                    e.State = InvestmentState.Requested;
                    e.CreateAlert(InvestmentAlert.InvestmentSent, recipient: InvestmentApprover);
                },
            }.Register();

            new Execute(InvestmentOperation.Approve)
            {
                FromStates = { InvestmentState.Requested},
                ToStates = { InvestmentState.Approved},
                Execute = (e, _) =>
                {
                    e.RejectComment = null;
                    e.State = InvestmentState.Approved;
                    e.Approver = UserEntity.Current;
                    e.CreateAlert(InvestmentAlert.InvestmentApproved, recipient: e.Requester, textArguments: new[] { UserEntity.Current.ToString() });
                },
            }.Register();

            new Execute(InvestmentOperation.Reject)
            {
                FromStates = { InvestmentState.Requested },
                ToStates = { InvestmentState.Rejected},
                Execute = (e, args) =>
                {                    
                    e.RejectComment = args.GetArg<string>();
                    e.State = InvestmentState.Rejected;
                    e.Approver = UserEntity.Current;
                    e.CreateAlert(InvestmentAlert.InvestmentRejected, recipient: e.Requester, textArguments: new[] { UserEntity.Current.ToString() });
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

            new Execute(InvestmentOperation.CreateNewProject)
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

                    e.Members.Select(m => new ProjectMemberEntity
                    {
                        Project = project.ToLite(),
                        User = m,
                        ProjectAccess = ProjectAccessType.Admin,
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

                    if(!e.Members.Any(m => m.Is(e.ProjectManager)))
                    {
                        new ProjectMemberEntity
                        {
                            Project = project.ToLite(),
                            User = e.ProjectManager,
                            ProjectAccess = ProjectAccessType.Admin,
                        }.Execute(ProjectMemberOperation.Save);

                        if (!e.ProjectManager.Is(UserEntity.Current))
                            project.CreateAlert(ProjectAlert.AddedAsMemberOfProject, recipient: e.ProjectManager, groupTarget: project.ToLite());
                    }


                    var column = new ColumnEntity
                    {
                        Name = "To Do",
                        Project = project.ToLite(),
                    }.Execute(ColumnOperation.Save);

                    new BoardEntity
                    {
                        Name = "Board",
                        Project = project.ToLite(),
                        Columns = new List<Lite<ColumnEntity>> { column.ToLite() }.ToMList(),
                    }.Execute(BoardOperation.Save);

                    var order = new OrderEntity
                    {
                        Customer = InternalProjectCustomer,
                        NavisionOrderNumber = e.InvestId(),
                        OrderDesignation = e.Title,
                        SignatureEmailReceiver = model.SignatureEmailReceiver,
                        TimeCategories = { new OrderTimeCategoryEntity() { Name = "Normal", IsDefault = true } }
                    };
                    order.Mixin<OrderDocumentMixin>().WordTemplate = model.WordTemplate;                    
                    order.Execute(OrderOperation.Save);
                    order.Execute(OrderOperation.Activate);

                    var op = new OrderPositionEntity
                    {
                        Projects = { project.ToLite() },
                        Order = order.ToLite(),
                        Role = model.Role,
                        OrderReference = model.OrderReference,
                        TotalMaxTime = e.TotalHours,
                        PricePerHour = PricePerHour,
                        Type = OrderPositionType.Productive,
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
                    e.Save();
                },
            }.Register();

            new Delete(InvestmentOperation.Delete)
            {
                FromStates = { InvestmentState.Draft, InvestmentState.Rejected, InvestmentState.Requested, InvestmentState.Approved, InvestmentState.Archived},
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
