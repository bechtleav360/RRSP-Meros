
using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Meros.Tasks;
using Meros.WorkLogs.Orders;
using Meros.WorkLogs.Documents;
using Meros.WorkLogs.Customers;
using Meros.WorkLogs;

namespace Meros.WorkLogs.Scripts;

public class BillingController : ControllerBase
{
#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
    public class OrderPositionInfoResponse
    {
        public BillableBehaviour Behaviour { get; set; }

        public List<OrderPositionInfoElement>? OrderPositions { get; set; }
    }

    public class OrderPositionInfoElement
    {
        public Lite<OrderPositionEntity>? OrderPosition { get; set; }
        public OrderPositionState State { get; set; }
        public decimal? ConsumedTime { get; set; }
        public decimal? MaxTime { get; set; }

        public Lite<OrderEntity> Order { get; set; }
        public decimal? OrderConsumedPercentage { get; set; }
    }

    public class OrderPositionInfoRequest
    {
        public Lite<OrderPositionEntity>? OrderPosition { get; set; }
        public Lite<TaskEntity>? Task { get; set; }
        public Lite<UserEntity>? User { get; set; }
    }
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

    [HttpPost("api/orderPositionInfo")]
    public OrderPositionInfoResponse? GetOrderPositionInfo([FromBody, Required] OrderPositionInfoRequest req)
    {
        using (AuthLogic.Disable())
        {
            if (req.OrderPosition != null)
            {
                var opi = req.OrderPosition.InDB(req => new OrderPositionInfoElement
                {
                    OrderPosition = req.ToLite(),
                    MaxTime = req.TotalMaxTime,
                    ConsumedTime = req.ConsumedTime(),
                    State = req.State,
                    Order = req.Order,
                    OrderConsumedPercentage = req.Order.Entity.MaxCost, //will be divided
                });

                if (opi.OrderConsumedPercentage.HasValue)
                    opi.OrderConsumedPercentage = req.OrderPosition.InDB(op => op.Order.Entity.ConsumedCost()) / opi.OrderConsumedPercentage;

                return new OrderPositionInfoResponse
                {
                    Behaviour = BillableBehaviour.Workable,
                    OrderPositions = new List<OrderPositionInfoElement> { opi }
                };
            }
            else
            {
                var task = req.Task!.Retrieve();

                var rule = BillingScriptLogic.ApplicableRule(task, req.User!);

                if (rule == null || rule.ThenBehaviour != BillableBehaviour.Workable)
                {
                    return new OrderPositionInfoResponse
                    {
                        Behaviour = rule?.ThenBehaviour ??
                        (Database.Query<OrderPositionEntity>().Any(op => op.Projects.Contains(task.Project)) ? BillableBehaviour.NotWorkable : BillableBehaviour.Workable),
                    };
                }
  
                return new OrderPositionInfoResponse
                {
                    Behaviour = rule.ThenBehaviour,
                    OrderPositions = rule.ThenOrderPosition == null ? null : GetAllOrderPositions(rule.ThenOrderPosition),
                };
            }
        }
    }

    private List<OrderPositionInfoElement> GetAllOrderPositions(Lite<OrderPositionEntity> orderPosition)
    {
        var op = orderPosition.InDB(req => new
        {
            req.Successor,
            Element = new OrderPositionInfoElement
            {
                OrderPosition = req.ToLite(),
                MaxTime = req.TotalMaxTime,
                ConsumedTime = req.ConsumedTime(),
                State = req.State,
                Order = req.Order,
                OrderConsumedPercentage = req.Order.Entity.MaxCost,
            }
        });

        if (op.Element.OrderConsumedPercentage.HasValue)
            op.Element.OrderConsumedPercentage = orderPosition.InDB(op => op.Order.Entity.ConsumedCost()) / op.Element.OrderConsumedPercentage.Value;

        if(op.Successor == null)
        {
            return new List<OrderPositionInfoElement> { op.Element };
        }
        else
        {
            var list = GetAllOrderPositions(op.Successor);
            list.Insert(0, op.Element);
            return list;
        }
    }

    [HttpPost("api/billableDay")]
    public List<BillableWorkLogDTO> BillableDay([FromBody, Required]BillableDayRequestModel billableDayRequestModel)
    {
       var list = Database.Query<WorkLogEntity>().Where(bl => bl.Billable != null && bl.Date == billableDayRequestModel.Date && bl.User.Is(billableDayRequestModel.User)
       && (bl.Billable!.Order.Is(billableDayRequestModel.Order) || billableDayRequestModel.Order == null))
            .Select(bl => new BillableWorkLogDTO()
            {
                WorkLog = bl,
                Task = bl.Task,
                Order = bl.Billable!.OrderPosition.Entity.Order,
                Customer = bl.Billable!.OrderPosition.Entity.Order.Entity.Customer.Entity,
                OrderPositionType = bl.Billable!.OrderPosition.Entity.Type,
            }).ToList();
        return list;
    }

    [HttpPost("api/combineBillingDocument")]
    public FileStreamResult CombineBillingDocument([Required, FromBody]List<Lite<BillingDocumentEntity>> documents)
    {
        var file = BillingDocumentLogic.CombineDocuments(documents);

        return MimeMapping.GetFileStreamResult(new MemoryStream(file.Bytes), file.FileName);
    }
}

#pragma warning disable CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.
public class BillableWorkLogDTO
{
    public WorkLogEntity WorkLog;
    public Lite<TaskEntity>? Task;
    public Lite<OrderEntity> Order;
    public CustomerEntity Customer;
    public OrderPositionType? OrderPositionType;
}
#pragma warning restore CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.
