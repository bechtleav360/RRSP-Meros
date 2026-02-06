using Meros.Project;
using Meros.Project.Customers;
using Meros.Risk;

namespace Meros.PlanningProject.PSC;

public static class AssumptionLogic
{
    [AutoExpressionField]
    public static RiskEntity? AssumptionRisk(this AssumptionEntity e) => As.Expression(() =>
        Database.Query<RiskEntity>().Where(r => r.Mixin<RiskAssumptionMixin>().Assumption.Is(e)).SingleOrDefault());

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(RiskEntity), typeof(RiskAssumptionMixin));

        sb.Include<AssumptionEntity>()
            .WithExpressionTo(e => e.AssumptionRisk())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.UniqID,
                e.RouteId,
                e.Title,
                e.Domain,
            });

        Schema.Current.EntityEvents<RiskEntity>().PreUnsafeDelete += query => {
            query.Where(r => r.Mixin<RiskAssumptionMixin>().Assumption != null).Select(r => r.Mixin<RiskAssumptionMixin>().Assumption!.Entity)
                .UnsafeUpdate(a => a.IsRisk, a => false);
            return null;
        };

        AssumptionGraph.Register();

        DomainRoleLogic.RegisterDomain<AssumptionEntity>(pa => pa.Domain);

    }

    public class AssumptionGraph : Graph<AssumptionEntity>
    {
        public static void Register()
        {
            new Execute(AssumptionOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.HandleSave();

                    if (e.IsRisk && (e.IsNew || e.AssumptionRisk() == null))
                    {
                        e.Save();
                        var customer = (PropertyRoute.Construct((RiskEntity r) => r.Customer).GetImplementations().Types.Count() > 0) ?
                            ((Lite<ProjectEntity>)e.Domain).RetrieveFromCache().Customers().Select(c => c.ToLite()).FirstOrDefault() : null;
                        using (OperationLogic.AllowSave<RiskEntity>())
                        {
                            var risk = new RiskEntity
                            {
                                Domain = e.Domain,
                                Customer = customer,
                                Date = Clock.Now.ToDateOnly(),
                                Title = AssumptionMessage.RiskFromAssumption0.NiceToString(e.ToString()),
                                RiskNumber = (Database.Query<RiskEntity>().Where(pr => pr.Domain.Is(e.Domain) && pr.Customer.Is(customer)).Max(pr => pr.RiskNumber) ?? 0) + 1,
                                Status = RiskStatusType.Draft,                                
                            }.SetMixin((RiskAssumptionMixin r) => r.Assumption, e.ToLite()).Save();
                        }
                    }
                },
            }.Register();

            new Execute(AssumptionOperation.CreateSibling)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<AssumptionEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(AssumptionOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
                },
            }.Register();

            new Delete(AssumptionOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();
                },
            }.Register();
        }
    }
}
