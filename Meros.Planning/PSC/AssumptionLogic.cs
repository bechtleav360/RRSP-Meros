using Meros.Project;
using Meros.Project.Customers;
using Meros.Risk;

namespace Meros.Planning.PSC;

public static class AssumptionLogic
{
    [AutoExpressionField]
    public static RiskEntity? AssumptionRisk(this ProjectAssumptionEntity e) => As.Expression(() =>
        Database.Query<RiskEntity>().Where(r => r.Mixin<RiskAssumptionMixin>().Assumption.Is(e)).SingleOrDefault());

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(RiskEntity), typeof(RiskAssumptionMixin));

            sb.Include<ProjectAssumptionEntity>()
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

            ProjectAssumptionGraph.Register();
        }
    }

    public class ProjectAssumptionGraph : Graph<ProjectAssumptionEntity>
    {
        public static void Register()
        {
            new Execute(ProjectAssumptionOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.HandleSave();

                    if (e.IsRisk && e.AssumptionRisk() == null)
                    {
                        e.Save();
                        var customer = ((Lite<ProjectEntity>)e.Domain).RetrieveFromCache().Customers().Select(c => c.ToLite()).FirstOrDefault();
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

            new Execute(ProjectAssumptionOperation.CreateSibling)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<ProjectAssumptionEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(ProjectAssumptionOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
                },
            }.Register();

            new Delete(ProjectAssumptionOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();
                },
            }.Register();
        }
    }
}
