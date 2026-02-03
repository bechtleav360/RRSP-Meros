using Meros.Project.Orders;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Engine.Sync;
using System.Collections.Frozen;

namespace Meros.Project.Customers;

public static class CustomerProjectLogic
{

    [AutoExpressionField]
    public static IQueryable<CustomerEntity> Customers(this IDomainEntity e) =>
        As.Expression(() => Database.Query<CustomerDomainEntity>().Where(a => a.Domain.Is(e)).Select(a => a.Customer.Entity));

    [AutoExpressionField]
    public static IQueryable<IDomainEntity> Domains(this CustomerEntity e) =>
        As.Expression(() => Database.Query<CustomerDomainEntity>().Where(a => a.Customer.Is(e)).Select(a => a.Domain.Entity));

    static ResetLazy<FrozenDictionary<Lite<CustomerEntity>, List<Lite<IDomainEntity>>>> customerLazy;

    static readonly Variable<bool> tempDisabled = Statics.ThreadVariable<bool>("customerProject");

    public static IDisposable? Disable()
    {
        if (tempDisabled.Value) return null;
        tempDisabled.Value = true;
        return new Disposable(() => tempDisabled.Value = false);
    }

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<CustomerDomainEntity>()
            .WithUniqueIndex(e => new { e.Customer, e.Domain })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Customer,
                e.Domain
            });

        QueryLogic.Expressions.Register((IDomainEntity p) => p.Customers(), () => typeof(CustomerEntity).NicePluralName());
        QueryLogic.Expressions.Register((CustomerEntity p) => p.Domains(), () => DomainRoleMessage.Domains.NiceToString());

        customerLazy = sb.GlobalLazy(() => Database.Query<CustomerDomainEntity>().GroupToFrozenDictionary(a => a.Customer, a => a.Domain), new InvalidateWith(typeof(CustomerDomainEntity)));

        sb.Schema.WhenIncluded<OrderProjectEntity>(() =>
        {
            sb.Schema.EntityEvents<OrderProjectEntity>().Saving += e =>
            {
                if (tempDisabled.Value)
                    return;

                if (!e.IsNew)
                {
                    var oldCustomer = e.InDB(a => a.Customer);
                    if (!oldCustomer.Is(e.Customer))
                        SyncCustomerOnCommit(oldCustomer);
                }

                SyncCustomerOnCommit(e.Customer);
            };

            sb.Schema.EntityEvents<OrderProjectEntity>().PreUnsafeDelete += (query) =>
            {
                if (tempDisabled.Value)
                    return null;

                var customers = query.Select(a => a.Customer).ToList();
                return new Disposable(() =>
                {
                    foreach (var c in customers)
                    {
                        SyncCustomerOnCommit(c);
                    }
                });

            };

        });

        DomainRoleLogic.RegisterModuleName(typeof(CustomerProjectLogic), () => typeof(CustomerEntity).NicePluralName());

        DomainRoleLogic.RegisterDomain<CustomerDomainEntity>(cp => cp.Domain, compile: true);
        DomainRoleLogic.RegisterDomains<CustomerEntity>(c => c.Domains().Select(a => a.ToLite()), overridePr: PropertyRoute.Construct((CustomerDomainEntity p) => p.Domain), getDomainsFunc: c => c.ToLite().GetDomains());

        TypeConditionLogic.Register(DomainCondition.Domain_Read,
           (CustomerGroupEntity cg) => Database.Query<CustomerDomainEntity>().Any(o => o.InCondition(DomainCondition.Domain_Read) && o.Customer.Entity.Groups.Contains(cg)),
           (CustomerGroupEntity cg) => cg.ToLite().GetCustomersFromCache().Any(c => c.InCondition(DomainCondition.Domain_Read))
           );
        TypeConditionLogic.Register(DomainCondition.Domain_Write,
            (CustomerGroupEntity cg) => Database.Query<CustomerDomainEntity>().Any(o => o.InCondition(DomainCondition.Domain_Write) && o.Customer.Entity.Groups.Contains(cg)),
            (CustomerGroupEntity cg) => cg.ToLite().GetCustomersFromCache().Any(c => c.InCondition(DomainCondition.Domain_Write))
            );
        TypeConditionLogic.Register(DomainCondition.Domain_Admin,
            (CustomerGroupEntity cg) => Database.Query<CustomerDomainEntity>().Any(cp => cp.InCondition(DomainCondition.Domain_Admin) && cp.Customer.Entity.Groups.Contains(cg)),
            (CustomerGroupEntity cg) => cg.ToLite().GetCustomersFromCache().Any(c => c.InCondition(DomainCondition.Domain_Admin))
            );
    }

    public static List<Lite<IDomainEntity>> GetDomains(this Lite<CustomerEntity> customer)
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
        var current = Database.Query<CustomerDomainEntity>().Where(cp => cp.Customer.Is(c)).ToList();

        var should = Database.Query<OrderProjectEntity>()
            .Where(op => op.Customer.Is(c) && op.State == OrderState.Active)
            .SelectMany(a => a.Domains)
            .Distinct()
            .ToList()
            .Distinct();

 
        Synchronizer.Synchronize(
              newDictionary: should.ToDictionary(a => a),
              oldDictionary: current.ToDictionaryEx(n => n.Domain),
              createNew: (k, n) =>
              {
                  new CustomerDomainEntity { Customer = c, Domain = n }.Save();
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
