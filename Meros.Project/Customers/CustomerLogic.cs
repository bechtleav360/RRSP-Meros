using Meros.Project.Orders;
using Signum.Authorization;
using System.Collections.Frozen;
using System.Collections.ObjectModel;

namespace Meros.Project.Customers;

public static class CustomerLogic
{
    static ResetLazy<FrozenDictionary<Lite<CustomerGroupEntity>, ReadOnlyCollection<CustomerEntity>>> CustomerGroupToCustomerCache = null!;
    public static ReadOnlyCollection<CustomerEntity> GetCustomersFromCache(this Lite<CustomerGroupEntity> customer)
    {
        return CustomerGroupToCustomerCache.Value.TryGetC(customer) ?? ReadOnlyCollection<CustomerEntity>.Empty;
    }

    static ResetLazy<FrozenDictionary<Lite<CustomerEntity>, CustomerEntity>> CustomerCache = null!;
    public static CustomerEntity RetrieveFromCache(this Lite<CustomerEntity> customer)
    {
        return CustomerCache.Value.GetOrThrow(customer);
    }

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<CustomerEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.InternalName,
                    e.NameForBilling,
                    e.FromSystemHouse,
                });

            sb.Include<CustomerGroupEntity>()
              .WithSave(CustomerGroupOperation.Save)
              .WithDelete(CustomerGroupOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Name,
                  e.IsDummy,
              });

            CustomerGraph.Register();

            CustomerCache = sb.GlobalLazy(
               () => Database.Query<CustomerEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
               new InvalidateWith(typeof(CustomerEntity)));

            CustomerGroupToCustomerCache = sb.GlobalLazy(() =>
            (from c in CustomerCache.Value.Values
             from g in c.Groups
             group c by g into gr
             select KeyValuePair.Create(gr.Key.ToLite(), gr.ToReadOnly())).ToFrozenDictionaryEx(),
                 new InvalidateWith(typeof(CustomerEntity)));
        }
    }
}


public class CustomerGraph : Graph<CustomerEntity>
{
    public static void Register()
    {
        new Execute(CustomerOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => 
            {
                if (!e.Groups.Any(g => g.IsDummy))
                {
                    var count = Database.Query<CustomerGroupEntity>().Count(a => a.Name.StartsWith(e.InternalName));

                    e.Groups.Insert(0, new CustomerGroupEntity
                    {
                        Name = e.InternalName + (count == 0 ? "" : $" ({count + 1})"),
                        IsDummy = true,
                    }.Execute(CustomerGroupOperation.Save));
                }
            },
        }.Register();

        new Execute(CustomerOperation.SetOrderPositionResponsible)
        {
            Execute = (e, args) =>
            {
                var user = args.GetArg<Lite<UserEntity>>();
                Database.Query<OrderPositionEntity>().Where(op => op.Order.Entity.Customer.Is(e) && op.State == OrderPositionState.Active).UnsafeUpdate(op => op.Responsible, op => user);
            },
        }.Register();

        new Delete(CustomerOperation.Delete)
        {
            Delete = (e, _) =>
            {
                e.Delete();
            },
        }.Register();

        new Delete(CustomerOperation.DeleteWithAlternative)
        {
            Delete = (e, args) =>
            {
                var cust = args.GetArg<Lite<CustomerEntity>>();

                Database.Query<CustomerProjectEntity>()
                .Where(cp => cp.Customer.Is(e))
                .Where(cp => cp.Project.Entity.Customers().Any(c => c.Is(cust)))
                .UnsafeDelete();

                Administrator.MoveAllForeignKeys(e.ToLite(), cust);
                e.Delete();
            },
        }.Register();
    }
}
