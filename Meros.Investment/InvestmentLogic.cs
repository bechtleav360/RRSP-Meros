using Meros.Project;
using Meros.Project.Orders;
using Meros.WorkLogs;
using Microsoft.Graph.Education.Classes.Item.Assignments.Item.Submissions.Item.Return;
using Microsoft.Graph.Models.CallRecords;
using Microsoft.Graph.Models.IdentityGovernance;
using Signum.Authorization;

namespace Meros.Investment;

public static class InvestmentLogic
{
    [AutoExpressionField]
    public static InvestmentEntity? Next(this InvestmentEntity e) =>
        As.Expression(() => Database.Query<InvestmentEntity>().FirstOrDefault(a => a.Previous.Is(e)));

    [AutoExpressionField]
    public static int Year(this InvestmentEntity e) => As.Expression(() => e.Date.Year);

    [AutoExpressionField]
    public static IQueryable<OrderPositionEntity> OrderPositions(this InvestmentEntity e) =>
        As.Expression(() => Database.Query<OrderPositionEntity>().Where(op => op.Mixin<OrderPositionInvestmentMixin>().Investment.Is(e)));

    [AutoExpressionField]
    public static decimal Used(this InvestmentEntity e) =>
        As.Expression(() => e.OrderPositions().Sum(op => op.TotalMaxTime) ?? 0);

    [AutoExpressionField]
    public static decimal Consumed(this InvestmentEntity e) =>
        As.Expression(() => e.OrderPositions().Sum(op => op.ConsumedTime()));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(OrderPositionEntity), typeof(OrderPositionInvestmentMixin));

            sb.Include<InvestmentEntity>()
                .WithExpressionTo(e => e.OrderPositions())
                .WithQuery(() => DynamicQueryCore.Auto(
                    from e in Database.Query<InvestmentEntity>()
                    select new
                {
                    Entity = e,
                    e.Id,
                    e.Title,
                    Year = e.Year(),
                    e.TotalHours,
                    e.Description,
                    e.Requester,
                    e.Project,
                 }).ColumnDisplayName(a => a.Year, () => InvestmentMessage.Year.NiceToString()));
               
            QueryLogic.Expressions.Register((InvestmentEntity i) => i.Next(), InvestmentMessage.Next.NiceToString);

            QueryLogic.Expressions.Register((InvestmentEntity i) => i.Year(), InvestmentMessage.Year.NiceToString).ForceFormat = "D";
            QueryLogic.Expressions.Register((InvestmentEntity i) => i.Used(), InvestmentMessage.Used.NiceToString).Do(ei => {ei.ForceUnit = "hrs"; ei.ForceFormat = "N0";});
            QueryLogic.Expressions.Register((InvestmentEntity i) => i.Consumed(), InvestmentMessage.Consumed.NiceToString).Do(ei => { ei.ForceUnit = "hrs"; ei.ForceFormat = "N0"; });

            InvestmentGraph.Register();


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

            Validator.PropertyValidator((WorkLogEntity wl) => wl.Date).StaticPropertyValidation += (wl, pi) =>
            {
                var orderPosition = wl.Billable?.OrderPosition.Retrieve();
                if (orderPosition?.Type == OrderPositionType.Productive)
                {
                    var investment = orderPosition.Mixin<OrderPositionInvestmentMixin>().Investment!.Retrieve();
                    if (investment.Date.Year != wl.Date.Year)
                        return InvestmentMessage.TheOrderPosition0CanOnlyBookedOnYear1Contact2.NiceToString(orderPosition.ToString(), investment.Date.Year, orderPosition.Responsible);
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
                    Date = Clock.Now.ToDateOnly(),
                    Requester = UserEntity.Current,
                    State = InvestmentState.Draft,
                },
            }.Register();

            new ConstructFrom<InvestmentEntity>(InvestmentOperation.Clone)
            {
                CanConstruct = e => e.Project != null ? null : InvestmentMessage.InvestmentHasNotAssignedToAnyProject.NiceToString(),
                ToStates = { InvestmentState.Draft },
                Construct = (e, _) => new InvestmentEntity
                {
                    Date = Clock.Now.ToDateOnly(),
                    Requester = UserEntity.Current,
                    State = InvestmentState.Draft,
                    Title = "Clone of " + e.Title,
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
                    e.State = InvestmentState.Requested;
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

            new Delete(InvestmentOperation.Delete)
            {
                FromStates = { InvestmentState.Draft},
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
