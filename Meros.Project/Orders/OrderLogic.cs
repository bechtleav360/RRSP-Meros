using Meros.Project;
using Meros.Project.Customers;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Files;
using Signum.Word;
using System.Collections.Frozen;
using System.Collections.Generic;
using System.Collections.ObjectModel;


namespace Meros.Project.Orders;

public static class OrderLogic
{
    static Func<Lite<UserEntity>> getDefaultAccountReceiver = null!;
    public static Lite<UserEntity> DefaultAccountReceiver
    {
        get { return getDefaultAccountReceiver(); }
    }

    [AutoExpressionField]
    public static IQueryable<Lite<UserEntity>> BillingUsers(this ProjectEntity proj) =>
        As.Expression(() => Database.Query<MemberEntity>().Where(dm => dm.Domain.Is(proj.ToLite()) && 
            dm.Role!.Entity.Mixin<DomainRoleBillingMixin>().Billing != AccessLevel.None && !dm.Deleted).Select(a => a.User));

    [AutoExpressionField]
    public static IQueryable<OrderProjectEntity> Orders(this CustomerEntity c) =>
        As.Expression(() => Database.Query<OrderProjectEntity>().Where(o => o.Customer.Is(c)));

    [AutoExpressionField]
    public static IQueryable<OrderPositionEntity> OrderPositions(this OrderProjectEntity o) =>
        As.Expression(() => Database.Query<OrderPositionEntity>().Where(op => op.Order.Is(o)));

    [AutoExpressionField]
    public static IQueryable<ProjectEntity> Projects(this OrderProjectEntity o) =>
        As.Expression(() => Database.Query<ProjectEntity>().Where(p => p.OrdersPositions().Any(op => op.Order.Is(o))));

    [AutoExpressionField]
    public static IQueryable<OrderPositionEntity> OrdersPositions(this ProjectEntity p) =>
        As.Expression(() => Database.Query<OrderPositionEntity>().Where(op => op.Order.Entity.Projects.Contains(p.ToLite())));

    [AutoExpressionField]
    public static IQueryable<OrderProjectEntity> Orders(this ProjectEntity p) =>
        As.Expression(() => Database.Query<OrderProjectEntity>().Where(o => o.Projects.Contains(p.ToLite())));

    [AutoExpressionField]
    public static IQueryable<ExternalBillableConceptEntity> ExternalBillableConcepts(this OrderPositionEntity e) =>
        As.Expression(() => Database.Query<ExternalBillableConceptEntity>().Where(a => a.OrderPosition.Is(e)));

    [AutoExpressionField]
    public static decimal? TotalPrice(this ExternalBillableConceptEntity e) => 
        As.Expression(() => e.TotalHours * e.OrderPosition.InDB(op => op.PricePerHour));

    [AutoExpressionField]
    public static decimal ExternalConsumedTime(this OrderPositionEntity op) => 
        As.Expression(() => op.ExternalBillableConcepts().Sum(bh => bh.TotalHours));

    [AutoExpressionField]
    public static decimal ExternalBilledTime(this OrderPositionEntity op) =>
        As.Expression(() => op.ExternalBillableConcepts().Where(ebc => ebc.BilledOn.HasValue).Sum(bh => bh.TotalHours));

    [AutoExpressionField]
    public static decimal ConsumedTime(this OrderPositionEntity op) =>
        As.Expression(() =>/* op.BillableWorkLogs().Sum(bh => bh.Duration) +*/ op.ExternalConsumedTime());

    [AutoExpressionField]
    public static decimal BilledTime(this OrderPositionEntity op) =>
        As.Expression(() => /*op.BillableWorkLogs().Where(bl => bl.Billable!.Document != null).Sum(bh => bh.Duration) +*/
            op.ExternalBillableConcepts().Where(ebc => ebc.BilledOn.HasValue).Sum(ebc => ebc.TotalHours));

    [AutoExpressionField]
    public static decimal? ConsumedCost(this OrderPositionEntity op) =>
        As.Expression(() => op.ConsumedTime() * op.PricePerHour);

    [AutoExpressionField]
    public static decimal? BilledCost(this OrderPositionEntity op) =>
        As.Expression(() => op.BilledTime() * op.PricePerHour);

    [AutoExpressionField]
    public static decimal InternalConsumedTime(this OrderPositionEntity op) =>
        As.Expression(() => 0m /*op.BillableWorkLogs().Sum(bh => bh.Duration)*/);

    [AutoExpressionField]
    public static decimal InternalBilledTime(this OrderPositionEntity op) =>
        As.Expression(() => 0m /*op.BillableWorkLogs().Where(bl => bl.Billable!.Document != null).Sum(bh => bh.Duration)*/);

    [AutoExpressionField]
    public static decimal? RemainingTime(this OrderPositionEntity op) =>
        As.Expression(() => op.TotalMaxTime - op.ConsumedTime());

    [AutoExpressionField]
    public static decimal? RemainingCost(this OrderPositionEntity op) =>
        As.Expression(() => (op.TotalMaxTime - op.ConsumedTime()) * op.PricePerHour);

    [AutoExpressionField]
    public static decimal? RemainingCost(this OrderProjectEntity o) =>
        As.Expression(() => (o.MaxCost - o.OrderPositions().Sum(op => op.ConsumedCost())));

    [AutoExpressionField]
    public static decimal? ConsumedPercentage(this OrderPositionEntity op) =>
        As.Expression(() => op.TotalMaxTime.HasValue ? op.ConsumedTime() / op.TotalMaxTime : (decimal?)null);

    [AutoExpressionField]
    public static decimal? ConsumedCost(this OrderProjectEntity o) =>
        As.Expression(() => o.OrderPositions().Sum(op => op.ConsumedCost()));

    [AutoExpressionField]
    public static decimal? BilledCost(this OrderProjectEntity o) =>
        As.Expression(() => o.OrderPositions().Sum(op => op.BilledCost()));

    [AutoExpressionField]
    public static bool HasExternal(this OrderProjectEntity o) =>
        As.Expression(() => Database.Query<ExternalBillableConceptEntity>().Any(a => a.OrderPosition.Entity.Order.Is(o)));

    [AutoExpressionField]
    public static decimal? CalculatedMaxCost(this OrderProjectEntity o) =>
        As.Expression(() => o.OrderPositions().Any(op => op.TotalMaxTime == null) ? null : 
            o.OrderPositions().Sum(op => op.TotalMaxTime * op.PricePerHour));

    [AutoExpressionField]
    public static decimal? PricePerDay(this OrderPositionEntity op) => 
        As.Expression(() => op.PricePerHour! * 8);

    [AutoExpressionField]
    public static EmailOwnerData AccountingEmailOwnerData(this OrderProjectEntity o) =>
        As.Expression(() => new EmailOwnerData
        {
            CultureInfo = o.OverrideAccountingEmailReceiver != null ? o.OverrideAccountingEmailReceiver.Entity.EmailOwnerData.CultureInfo : DefaultAccountingReceiverOwnerData().CultureInfo,
            DisplayName = o.OverrideAccountingEmailReceiver != null ? o.OverrideAccountingEmailReceiver.Entity.EmailOwnerData.DisplayName : DefaultAccountingReceiverOwnerData().DisplayName,
            Email = o.OverrideAccountingEmailReceiver != null ? o.OverrideAccountingEmailReceiver.Entity.EmailOwnerData.Email : DefaultAccountingReceiverOwnerData().Email,
            Owner = o.OverrideAccountingEmailReceiver != null ? o.OverrideAccountingEmailReceiver.Entity.EmailOwnerData.Owner : DefaultAccountingReceiverOwnerData().Owner,
        });

    static EmailOwnerData DefaultAccountingReceiverOwnerData() => DefaultAccountReceiver.RetrieveAndRemember().EmailOwnerData;


    static ResetLazy<FrozenDictionary<Lite<OrderPositionEntity>, OrderPositionEntity>> OrderPositionCache = null!;
    public static OrderPositionEntity RetrieveFromCache(this Lite<OrderPositionEntity> orderPosition)
    {
        return OrderPositionCache.Value.GetOrThrow(orderPosition);
    }

    static ResetLazy<FrozenDictionary<Lite<OrderProjectEntity>, OrderProjectEntity>> OrderCache = null!;
    public static OrderProjectEntity RetrieveFromCache(this Lite<OrderProjectEntity> order)
    {
        return OrderCache.Value.GetOrThrow(order);
    }

    static ResetLazy<FrozenDictionary<Lite<CustomerEntity>, ReadOnlyCollection<OrderProjectEntity>>> CustomerToOrderCache = null!;
    public static ReadOnlyCollection<OrderProjectEntity> GetOrderProjectsFromCache(this Lite<CustomerEntity> customer)
    {
        return CustomerToOrderCache.Value.TryGetC(customer) ?? ReadOnlyCollection<OrderProjectEntity>.Empty;
    }

    static ResetLazy<FrozenDictionary<Lite<OrderProjectEntity>, OrderTimeCategoryEntity>> DefaultOrderTimeCategoryCache = null!;
    public static OrderTimeCategoryEntity DefaultOrderTimeCategory(this Lite<OrderProjectEntity> order)
    {
        return DefaultOrderTimeCategoryCache.Value.TryGetC(order) ?? 
            throw new InvalidOperationException(OrderMessage.TheOrder0HasNoDefaultTimeCategory.NiceToString(order)); ;
    }

    public static void Start(SchemaBuilder sb, 
        Func<Lite<UserEntity>> getDefaultAccountReceiverConfig, 
        IFileTypeAlgorithm orderAttachmentsFolder,
        IFileTypeAlgorithm externalBillableAttachmentFolder)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        getDefaultAccountReceiver = getDefaultAccountReceiverConfig;

        sb.Include<OrderProjectEntity>()
            .WithVirtualMList((OrderProjectEntity o) => o.TimeCategories, cat => cat.Order)
            .WithExpressionFrom((CustomerEntity e) => e.Orders())
            .WithExpressionTo(o => o.Projects())
            .WithQuery(() => DynamicQueryCore.Auto(
                from e in Database.Query<OrderProjectEntity>()
                select new
                {
                    Entity = e,
                    e.Id,
                    e.NavisionOrderNumber,
                    e.Customer,
                    e.State,
                    e.MaxCost,
                    BudgetOverview = new OrderBudgetModel
                    {
                        MaxCost = e.MaxCost,
                        ConsumedCost = e.ConsumedCost(),
                        BilledCost = e.BilledCost(),
                    },
                }).ColumnDisplayName(o => o.BudgetOverview, () => OrderMessage.BudgetOverview.NiceToString()));

        OrderGraph.Register();

        QueryLogic.Expressions.Register((OrderProjectEntity e) => e.AccountingEmailOwnerData());
        QueryLogic.Expressions.Register((ProjectEntity e) => e.Orders());
        QueryLogic.Expressions.Register((ProjectEntity p) => p.BillingUsers(), ProjectMessage.BillingUsers);

        sb.Include<BillingTypeEntity>()
              .WithSave(BillingTypeOperation.Save)
              .WithDelete(BillingTypeOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Name,
                  e.Type
              });

        sb.Include<OrderPositionEntity>()
            .WithUniqueIndex(a => new { a.Order, a.Role, a.OrderReference })
            .WithExpressionFrom((ProjectEntity e) => e.OrdersPositions())
            .WithExpressionFrom((OrderProjectEntity o) => o.OrderPositions())
            .WithQuery(() => DynamicQueryCore.FromSelector((OrderPositionEntity e) => new
            {
                Entity = e,
                e.Id,
                e.Role,
                e.OrderReference,
                e.State,
                e.Type,
                e.PricePerHour,
                e.TotalMaxTime,
                e.Responsible,
                BudgetOverview = new OrderPositionBudgetModel
                {
                    TotalMaxTime = e.TotalMaxTime, 
                    ExternalConsumedTime = e.ExternalConsumedTime(),
                    ExternalBilledTime = e.ExternalBilledTime(),
                    InternalConsumedTime = e.InternalConsumedTime(),
                    InternalBilledTime = e.InternalBilledTime(),
                },
                e.Order,
                ConsumedTime = e.ConsumedTime(),
                BilledTime = e.BilledTime(),
                ConsumedPercentage = e.ConsumedPercentage(),
            })
            .ColumnDisplayName(a => a.ConsumedTime, () => OrderMessage.ConsumedTime.NiceToString())
            .ColumnDisplayName(a => a.BilledTime, () => OrderMessage.BilledTime.NiceToString())
            .Column(a => a.ConsumedPercentage, c => { c.OverrideDisplayName = () => OrderMessage.ConsumedPercentage.NiceToString(); c.Unit = null; c.Format = "p"; })
            .ColumnDisplayName(a => a.BudgetOverview, () => OrderMessage.BudgetOverview.NiceToString())
            );

        OrderPositionCache = sb.GlobalLazy(
            () => Database.Query<OrderPositionEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
            new InvalidateWith(typeof(OrderPositionEntity)));

        OrderCache = sb.GlobalLazy(
            () => Database.Query<OrderProjectEntity>().ToFrozenDictionaryEx(a => a.ToLite()),
            new InvalidateWith(typeof(OrderProjectEntity)));

        CustomerToOrderCache = sb.GlobalLazy(
         () => OrderCache.Value.Values.GroupBy(a => a.Customer).ToFrozenDictionary(gr => gr.Key, gr => gr.ToReadOnly()),
         new InvalidateWith(typeof(OrderProjectEntity)));

        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.ConsumedTime(), OrderMessage.ConsumedTime);
        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.ConsumedCost(), OrderMessage.ConsumedCost).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.BilledCost(), OrderMessage.BilledCost).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.RemainingTime(), OrderMessage.RemainingTime);
        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.RemainingCost(), OrderMessage.RemainingCost).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.BilledTime(), OrderMessage.BilledTime);
        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.ConsumedPercentage(), OrderMessage.ConsumedPercentage).Do(ex => { ex.ForceUnit = null; ex.ForceFormat = "p"; });
        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.PricePerDay(), OrderMessage.PricePerDay);
        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.ExternalBillableConcepts());
        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.ExternalConsumedTime(), OrderMessage.ExternalConsumedTime);
        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.ExternalBilledTime(), OrderMessage.ExternalBilledTime);
        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.InternalConsumedTime(), OrderMessage.InternalConsumedTime);
        QueryLogic.Expressions.Register((OrderPositionEntity op) => op.InternalBilledTime(), OrderMessage.InternalBilledTime);

        QueryLogic.Expressions.Register((ExternalBillableConceptEntity e) => e.TotalPrice(), OrderMessage.TotalPrice).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });

        QueryLogic.Expressions.Register((OrderProjectEntity op) => op.HasExternal());
        QueryLogic.Expressions.Register((OrderProjectEntity op) => op.ConsumedCost(), OrderMessage.ConsumedCost).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((OrderProjectEntity op) => op.BilledCost(), OrderMessage.BilledCost).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((OrderProjectEntity op) => op.RemainingCost(), OrderMessage.RemainingCost).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((OrderProjectEntity op) => op.CalculatedMaxCost(), OrderMessage.CalculatedMaxCost).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });

        sb.Include<ExternalBillableConceptEntity>()
              .WithSave(ExternalBillableConceptOperation.Save)
              .WithDelete(ExternalBillableConceptOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.OrderPosition,
                  e.CreationDate,
                  e.TotalHours,
                  e.StartDate,
                  e.EndDate,
                  e.BilledOn,
                  e.Resource
              });

        FileTypeLogic.Register(OrderAttachmentFileType.Attachment, orderAttachmentsFolder);

        FileTypeLogic.Register(ExternalBillableConceptFileType.Attachment, externalBillableAttachmentFolder);

        sb.Include<OrderTimeCategoryEntity>()
          .WithUniqueIndex(a => new { a.Order, a.Name })
          .WithUniqueIndex(a => new { a.Order }, a => a.IsDefault)
          .WithQuery(() => e => new
          {
              Entity = e,
              e.Id,
              e.Name,
              e.IsDefault,
              e.Order,
          });

        DefaultOrderTimeCategoryCache = sb.GlobalLazy(
            () => Database.Query<OrderTimeCategoryEntity>().Where(a=>a.IsDefault).ToFrozenDictionaryEx(a => a.Order),
            new InvalidateWith(typeof(OrderTimeCategoryEntity)));

        OrderPositionGraph.Register();
    }

    public static void UpdateOrderMaxCost(this Lite<OrderProjectEntity> order)
    {
        if (order.InDB(o => !o.AvoidBookingOverLimit))
            order.InDB().UnsafeUpdate(o => o.MaxCost, o => o.CalculatedMaxCost());
    }

    public static void RegisterTypeConditions()
    {
        DomainRoleLogic.RegisterDomains<OrderProjectEntity>(op => op.Projects, dr => dr.Mixin<DomainRoleBillingMixin>().Billing, compile: true);
        DomainRoleLogic.RegisterDomains<OrderPositionEntity>(op => op.Order.Entity.Projects, dr => dr.Mixin<DomainRoleBillingMixin>().Billing,
            getDomainsFunc: op => op.Order.RetrieveFromCache().Projects().Select(a => a.ToLite()));
        DomainRoleLogic.RegisterDomains<OrderTimeCategoryEntity>(otc => otc.Order.Entity.Projects, dr => dr.Mixin<DomainRoleBillingMixin>().Billing,
            getDomainsFunc: otc => otc.Order.RetrieveFromCache().Projects().Select(a => a.ToLite()));

       DomainRoleLogic.RegisterDomains<ExternalBillableConceptEntity>(eb => eb.OrderPosition.Entity.Order.Entity.Projects, dr => dr.Mixin<DomainRoleBillingMixin>().Billing);

        TypeConditionLogic.Register(DomainCondition.Domain_Read,
            (CustomerGroupEntity cg) => Database.Query<OrderProjectEntity>().Any(o => o.InCondition(DomainCondition.Domain_Read) && o.Customer.Entity.Groups.Contains(cg)),
            (CustomerGroupEntity cg) => cg.ToLite().GetCustomersFromCache().Any(c => c.InCondition(DomainCondition.Domain_Read))
            );
        TypeConditionLogic.Register(DomainCondition.Domain_Write,
            (CustomerGroupEntity cg) => Database.Query<OrderProjectEntity>().Any(o => o.InCondition(DomainCondition.Domain_Write) && o.Customer.Entity.Groups.Contains(cg)),
            (CustomerGroupEntity cg) => cg.ToLite().GetCustomersFromCache().Any(c => c.InCondition(DomainCondition.Domain_Write))
            );
        TypeConditionLogic.Register(DomainCondition.Domain_Admin,
            (CustomerGroupEntity cg) => Database.Query<OrderProjectEntity>().Any(o => o.InCondition(DomainCondition.Domain_Admin) && o.Customer.Entity.Groups.Contains(cg)),
            (CustomerGroupEntity cg) => cg.ToLite().GetCustomersFromCache().Any(c => c.InCondition(DomainCondition.Domain_Admin))
            );
    }



    public class OrderPositionGraph : Graph<OrderPositionEntity, OrderPositionState>
    {
        public static void Register()
        {
            GetState = f => f.State;

            new Execute(OrderPositionOperation.Save)
            {
                FromStates = { OrderPositionState.Active },
                ToStates = { OrderPositionState.Active },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    if (!e.IsNew)
                        DetectCycle(e, new List<Lite<OrderPositionEntity>>());

                    e.Save();
                    e.Order.UpdateOrderMaxCost();
                },
            }.Register();

            new Execute(OrderPositionOperation.Close)
            {
                FromStates = { OrderPositionState.Active },
                ToStates = { OrderPositionState.Closed },
                Execute = (e, _) =>
                {
                    e.State = OrderPositionState.Closed;
                    e.Save();
                },
            }.Register();

            new Execute(OrderPositionOperation.Reactivate)
            {
                FromStates = { OrderPositionState.Closed },
                ToStates = { OrderPositionState.Active },
                Execute = (e, _) =>
                {
                    if (e.Order.Retrieve().State != OrderState.Active)
                        throw new InvalidOperationException(OrderMessage.TheOrder0IsNotActiveYet.NiceToString(e.Order));

                    e.State = OrderPositionState.Active;
                    e.Save();
                },
            }.Register();

            new Delete(OrderPositionOperation.Delete)
            {
                FromStates = { OrderPositionState.Closed },
                Delete = (e, _) =>
                {
                    e.Delete();
                }
            }.Register();

        }

        private static void DetectCycle(OrderPositionEntity op, List<Lite<OrderPositionEntity>> list)
        {
            list.Add(op.ToLite());

            if (list.Duplicates().Any())
                throw new InvalidOperationException("Cycle detected in successors:\n" + list.ToString("\n"));

            if (op.Successor != null)
                DetectCycle(op.Successor.Retrieve(), list);
        }
    }

    public class OrderGraph : Graph<OrderProjectEntity, OrderState>
    {
        public static void Register()
        {
            GetState = o => o.State;

            new Construct(OrderProjectOperation.Create)
            {
                ToStates = { OrderState.Draft },
                Construct = _ => new OrderProjectEntity
                {
                    TimeCategories = { new OrderTimeCategoryEntity() { Name = "Normal", IsDefault = true } }
                },
            }.Register();

            new Execute(OrderProjectOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                FromStates = { OrderState.Draft, OrderState.Active },
                ToStates = { OrderState.Draft, OrderState.Active },
                Execute = (e, _) => { },
            }.Register();

            new Execute(OrderProjectOperation.Activate)
            {
                CanBeModified = true,
                FromStates = { OrderState.Draft },
                ToStates = { OrderState.Active },
                Execute = (e, _) =>
                {
                    var customer = e.Customer.Retrieve();

                    e.State = OrderState.Active;
                    e.Save();
                },
            }.Register();

            new Execute(OrderProjectOperation.Reactivate)
            {
                FromStates = { OrderState.Closed },
                ToStates = { OrderState.Active },
                Execute = (e, _) =>
                {
                    var customer = e.Customer.Retrieve();

                    e.State = OrderState.Active;
                    e.Save();
                    foreach (var op in e.OrderPositions().Where(a => a.State == OrderPositionState.Closed))
                    {
                        op.Execute(OrderPositionOperation.Reactivate);
                    }
                },
            }.Register();

            new Execute(OrderProjectOperation.BackToDraft)
            {
                CanExecute = e => e.OrderPositions().Any() ? ValidationMessage._0ShouldBeEmpty.NiceToString(typeof(OrderPositionEntity).NiceName()) : null,
                FromStates = { OrderState.Active },
                ToStates = { OrderState.Draft },
                Execute = (e, _) =>
                {
                    e.State = OrderState.Draft;
                    e.Save();
                    foreach (var op in e.OrderPositions().Where(a => a.State == OrderPositionState.Active))
                    {
                        op.Execute(OrderPositionOperation.Close);
                    }
                },
            }.Register();

            new Execute(OrderProjectOperation.Close)
            {
                FromStates = { OrderState.Active },
                ToStates = { OrderState.Closed },
                Execute = (e, _) =>
                {
                    e.State = OrderState.Closed;
                    e.Save();
                    foreach (var op in e.OrderPositions().Where(a => a.State == OrderPositionState.Active))
                    {
                        op.Execute(OrderPositionOperation.Close);
                    }
                },
            }.Register();

            new Execute(OrderProjectOperation.SetOrderPositionResponsible)
            {
                FromStates = { OrderState.Active },
                ToStates = { OrderState.Active },
                Execute = (e, args) =>
                {
                    var user = args.GetArg<Lite<UserEntity>>();

                    e.OrderPositions().Where(op => op.State == OrderPositionState.Active).UnsafeUpdate(op => op.Responsible, op => user);
                },
            }.Register();

            new Delete(OrderProjectOperation.Delete)
            {
                FromStates = { OrderState.Draft, OrderState.Active, OrderState.Closed },
                Delete = (e, _) =>
                {
                    e.OrderPositions().UnsafeDelete();
                    e.Delete();
                },
            }.Register();
        }
    }
}



