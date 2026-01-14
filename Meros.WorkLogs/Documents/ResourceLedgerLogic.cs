using Meros.Project.Orders;
using Meros.Project;
using Signum.Authorization;

namespace Meros.WorkLogs.Documents;
public static class ResourceLedgerLogic
{
    [AutoExpressionField]
    public static IQueryable<ResourceLedgerEntity> ResourceLedgers(this BillingDocumentEntity d) =>
        As.Expression(() => Database.Query<ResourceLedgerEntity>().Where(a => a.BillingDocument.Is(d)));

    [AutoExpressionField]
    public static decimal ResourceLedgersTotalDays(this BillingDocumentEntity d) =>
    As.Expression(() => d.ResourceLedgers().Sum(a => a.TotalDays));

    [AutoExpressionField]
    public static decimal ResourceLedgersTotalHours(this BillingDocumentEntity d) =>
    As.Expression(() => d.ResourceLedgers().Sum(a => a.TotalHours));

    [AutoExpressionField]
    public static decimal ResourceLedgersTotalCost(this BillingDocumentEntity d) =>
    As.Expression(() => d.ResourceLedgers().Sum(a => a.TotalCost()));

    [AutoExpressionField]
    public static decimal TotalCost(this ResourceLedgerEntity e) => As.Expression(() => e.OrderPosition.InDB(op => op.PricePerHour ?? 0) * e.TotalHours);

    [AutoExpressionField]
    public static int ResourceNumber(this ResourceLedgerEntity e) => As.Expression(() => e.TargetResource == null ? 0 : e.TargetResource is Lite<UserEntity> ? 
        (e.TargetResource as Lite<UserEntity>)!.Entity.Mixin<UserWorkLogMixin>().ResourceNumber ?? 0 : 
        (e.TargetResource as Lite<SpecialResourceEntity>)!.Entity.ResourceNumber);

    [AutoExpressionField]
    public static string AccountName(this ResourceLedgerEntity e) => As.Expression(() => e.TargetResource == null ? "Not Defined" : e.TargetResource is Lite<UserEntity> ?
        (e.TargetResource as Lite<UserEntity>)!.Entity.Mixin<UserProjectMixin>().LastNameFirstName :
        (e.TargetResource as Lite<SpecialResourceEntity>)!.Entity.AccountName);

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<ResourceLedgerEntity>()
            .WithExpressionFrom((BillingDocumentEntity bd) => bd.ResourceLedgers())
            .WithUniqueIndex(e => new {e.BillingDocument, e.OrderPosition, e.User})
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Date,
                e.User,
                e.TotalHours,
                e.TargetResource,
                e.OrderPosition,
                e.BillingDocument,
            });

        QueryLogic.Expressions.Register((ResourceLedgerEntity rl) => rl.TotalCost()).Do(a => { a.ForceUnit = "€"; a.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((ResourceLedgerEntity rl) => rl.ResourceNumber());
        QueryLogic.Expressions.Register((ResourceLedgerEntity rl) => rl.AccountName());

        QueryLogic.Expressions.Register((BillingDocumentEntity bd) => bd.ResourceLedgersTotalDays()).Do(a => { a.ForceUnit = "€"; a.ForceFormat = "N4"; });
        QueryLogic.Expressions.Register((BillingDocumentEntity bd) => bd.ResourceLedgersTotalHours()).Do(a => { a.ForceUnit = "€"; a.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((BillingDocumentEntity bd) => bd.ResourceLedgersTotalCost()).Do(a => { a.ForceUnit = "€"; a.ForceFormat = "N2"; });

        ResourceLedgerGraph.Register();

        DomainRoleLogic.RegisterDomains<ResourceLedgerEntity>(rl => rl.BillingDocument!.Entity.Order.Entity.Domains, dr => dr.Mixin<DomainRoleBillingMixin>().Billing);
    }
    public class ResourceLedgerGraph : Graph<ResourceLedgerEntity, ResourceLedgerState>
    {
        public static void Register()
        {
            GetState = p => p.State;

            new ConstructFrom<BillingDocumentEntity>(ResourceLedgerOperation.CreateResourceLedgerFromBillingDocument)
            {
                CanConstruct = bd => bd.State.InState(BillingDocumentState.Generated),
                ToStates = { ResourceLedgerState.Draft },
                Construct = (doc, arg) => {

                    var user = arg.GetArg<Lite<UserEntity>>().Retrieve();

                    return new ResourceLedgerEntity
                    {
                        BillingDocument = doc.ToLite(),
                        User = user.ToLite(),
                        TargetResource = (Lite<Entity>?)user.Mixin<UserWorkLogMixin>().SpecialResource ?? user.ToLite(),
                        Date = Clock.Now.ToDateOnly(),
                        OrderPosition = Database.Query<OrderPositionEntity>().Where(a => a.Order.Is(doc.Order) && a.State == OrderPositionState.Active).Only()?.ToLite()!
                    };
                },
            }.Register();

            new Execute(ResourceLedgerOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                FromStates = { ResourceLedgerState.Draft },
                ToStates = { ResourceLedgerState.Draft },
                Execute = (e, _) => {
                },
            }.Register();

            new Execute(ResourceLedgerOperation.Send)
            {
                FromStates = { ResourceLedgerState.Draft },
                ToStates = { ResourceLedgerState.Sent },
                Execute = (e, _) => {
                    e.State = ResourceLedgerState.Sent;
                },
            }.Register();

            new Execute(ResourceLedgerOperation.Rollback)
            {
                FromStates = { ResourceLedgerState.Sent },
                ToStates = { ResourceLedgerState.Draft },
                Execute = (e, _) => {
                    e.State = ResourceLedgerState.Draft;
                },
            }.Register();

            new Execute(ResourceLedgerOperation.MoveHours)
            {
                FromStates = { ResourceLedgerState.Draft },
                ToStates = { ResourceLedgerState.Draft },
                Execute = (e, args) => {
                    var model = args.GetArg<ResourceLedgerMoveHourModel>();

                    var destSpecialResource = model.TargetResource;

                    var targetResourceLedger = Database.Query<ResourceLedgerEntity>().Where(rl => !rl.Is(e) && rl.User.Is(e.User) && rl.TargetResource.Is(destSpecialResource)).FirstOrDefault();
                    if(targetResourceLedger == null)
                    {
                        targetResourceLedger = new ResourceLedgerEntity
                        {
                            Date = e.Date,
                            User = e.User,
                            TargetResource = destSpecialResource.ToLite(),
                            OrderPosition = e.OrderPosition,
                            BillingDocument = e.BillingDocument,
                            State = e.State,
                            TotalHours = model.Hour,
                        };
                    }
                    else
                        targetResourceLedger.TotalHours += model.Hour;
                    
                    targetResourceLedger.Execute(ResourceLedgerOperation.Save);

                    e.TotalHours -= model.Hour;
                    e.Execute(ResourceLedgerOperation.Save);
                },
            }.Register();

            new Delete(ResourceLedgerOperation.Delete)
            {
                FromStates = { ResourceLedgerState.Draft },
                Delete = (e, _) =>
                {
                    e.Delete();
                },
            }.Register();
        }
    }

}
