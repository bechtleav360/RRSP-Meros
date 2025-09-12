using Meros.Project.Orders;
using Signum.Authorization;
using Signum.Engine.Sync;
using System.Collections.Frozen;

namespace Meros.Project.Customers;

public static class CustomerProjectLogic
{

    [AutoExpressionField]
    public static IQueryable<CustomerEntity> Customers(this ProjectEntity e) =>
        As.Expression(() => Database.Query<CustomerProjectEntity>().Where(a => a.Project.Is(e)).Select(a => a.Customer.Entity));

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Projects(this CustomerEntity e) =>
        As.Expression(() => Database.Query<CustomerProjectEntity>().Where(a => a.Customer.Is(e)).Select(a => a.Project.Entity));

    static ResetLazy<FrozenDictionary<Lite<CustomerEntity>, List<Lite<ProjectEntity>>>> customerLazy; 

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<CustomerProjectEntity>()
                .WithUniqueIndex(e => new { e.Customer, e.Project })
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Customer,
                    e.Project
                });

            QueryLogic.Expressions.Register((ProjectEntity p) => p.Customers(), () => typeof(CustomerEntity).NicePluralName());
            QueryLogic.Expressions.Register((CustomerEntity p) => p.Projects(), () => typeof(ProjectEntity).NicePluralName());

            customerLazy = sb.GlobalLazy(() => Database.Query<CustomerProjectEntity>().GroupToFrozenDictionary(a => a.Customer, a => a.Project), new InvalidateWith(typeof(CustomerProjectEntity)));

            sb.Schema.EntityEvents<OrderProjectEntity>().Saving += e =>
            {
                if (!e.IsNew)
                {
                    var oldCustomer = e.InDB(a => a.Customer);
                    if (!oldCustomer.Is(e.Customer))
                        SyncCustomerOnCommit(oldCustomer);
                }

                SyncCustomerOnCommit(e.Customer);
            };

            sb.Schema.EntityEvents<OrderPositionEntity>().Saving += (e) =>
            {
                var newCustomer = e.Order.EntityOrNull?.Customer ?? e.Order.InDB(a => a.Customer);
                if (!e.IsNew)
                {
                    var oldCustomer = e.InDB(a => a.Order.Entity.Customer);
                    if (!oldCustomer.Is(newCustomer))
                        SyncCustomerOnCommit(oldCustomer);
                }

                SyncCustomerOnCommit(newCustomer);
            };

            sb.Schema.EntityEvents<OrderProjectEntity>().PreUnsafeDelete += (query) =>
            {
                var customers = query.Select(a=>a.Customer).ToList();
                return new Disposable(() =>
                {
                    foreach (var c in customers)
                    {
                        SyncCustomerOnCommit(c);
                    }
                });

            };

            sb.Schema.EntityEvents<OrderPositionEntity>().PreUnsafeDelete += (query) =>
            {
                var customers = query.Select(a => a.Order.Entity.Customer).ToList();
                return new Disposable(() =>
                {
                    foreach (var c in customers)
                    {
                        SyncCustomerOnCommit(c);
                    }
                });
            };
        }
    }

    public static List<Lite<ProjectEntity>> GetProjects(this Lite<CustomerEntity> customer)
    {
        return customerLazy.Value.GetOrThrow(customer);
    }

    public static void SyncCustomerOnCommit(Lite<CustomerEntity> customer)
    {
        var customers = (HashSet<Lite<CustomerEntity>>)Transaction.UserData.GetOrCreate("Customers", () => new HashSet<Lite<CustomerEntity>>());
        customers.Add(customer);
        Transaction.PreRealCommit -= Transaction_PostRealCommit;
        Transaction.PreRealCommit += Transaction_PostRealCommit;
    }

    private static void Transaction_PostRealCommit(Dictionary<string, object> userData)
    {
        using (AuthLogic.Disable())
        {
            var customers = (HashSet<Lite<CustomerEntity>>)userData.GetOrThrow("Customers");
            foreach (var c in customers)
            {
                SyncCustomer(c);
            } 
        }
    }

    public static void SyncCustomer(Lite<CustomerEntity> c)
    {
        var current = Database.Query<CustomerProjectEntity>().Where(cp => cp.Customer.Is(c)).ToList();

        var should = Database.Query<OrderProjectEntity>()
            .Where(op => op.Customer.Is(c) && op.State == OrderState.Active)
            .SelectMany(a => a.Projects)
            .Distinct()
            .ToList();

        Synchronizer.Synchronize(
              newDictionary: should.ToDictionary(a => a),
              oldDictionary: current.ToDictionaryEx(n => n.Project),
              createNew: (k, n) =>
              {
                  new CustomerProjectEntity { Customer = c, Project = n }.Save();
              },
              removeOld: (k, o) =>
              {
                  o.Delete();
              },
              merge: (k, n, o) =>
              {

              });
    }
}
