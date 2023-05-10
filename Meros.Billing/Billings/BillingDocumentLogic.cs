using Agile360.Billing;
using Agile360.Working;
using Signum.Files;
using Signum.Mailing;
using Signum.Word;
using Agile360.Global;

namespace Agile360.Billing;

public static class BillingDocumentLogic
{

    [AutoExpressionField]
    public static IQueryable<WorkLogEntity> BillableWorkLogs(this BillingDocumentEntity bd) =>
        As.Expression(() => Database.Query<WorkLogEntity>().Where(wl => wl.Billable!.Document.Is(bd)));

    [AutoExpressionField]
    public static IQueryable<WorkLogEntity> BillableWorkLogs(this BillingDocumentFileEntity bdf) =>
        As.Expression(() => Database.Query<WorkLogEntity>()
        .Where(wl => wl.Billable!.Document.Is(bdf.BillingDocument) && wl.Billable.OrderPosition.Is(bdf.OrderPosition) && wl.User.Is(bdf.User)));

    [AutoExpressionField]
    public static decimal SumBillableWorkLogsDuration(this BillingDocumentFileEntity bd) => 
        As.Expression(() => bd.BillableWorkLogs().Sum(bh => bh.Duration));

    [AutoExpressionField]
    public static decimal SumBillableWorkLogsDurationDays(this BillingDocumentFileEntity bd) =>
        As.Expression(() => bd.BillableWorkLogs().Sum(bh => bh.Duration / 8));

    [AutoExpressionField]
    public static decimal? TotalCost(this BillingDocumentFileEntity bd) => As.Expression(() => bd.SumBillableWorkLogsDuration() * bd.OrderPosition.Entity.PricePerHour!);

    [AutoExpressionField]
    public static ResourceLedgerEntity? ResourceLedger(this BillingDocumentFileEntity e) =>
        As.Expression(() => Database.Query<ResourceLedgerEntity>()
        .Where(a => a.BillingDocument.Is(e.BillingDocument) && a.OrderPosition.Is(e.OrderPosition) && a.User.Is(e.User)).FirstOrDefault());


    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<BillingDocumentEntity>()
                .WithExpressionTo(bd => bd.BillableWorkLogs())
                .WithVirtualMList(bd => bd.GeneratedFiles, f => f.BillingDocument)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.StartTime,
                    e.EndTime,
                    e.State,
                    e.LastActionDate,
                    e.Order,
                    e.Order.Entity.Customer,
                });

            sb.Include<BillingDocumentFileEntity>()
              .WithExpressionTo(bdf => bdf.BillableWorkLogs())
              .WithExpressionTo(bdf => bdf.ResourceLedger())
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.BillingDocument,
                  e.OrderPosition,
                  e.User,
                  e.File,
              });

            QueryLogic.Expressions.Register((BillingDocumentFileEntity bd) => bd.SumBillableWorkLogsDuration(), BillingMessage.SumBillableWorkLogsDuration);
            QueryLogic.Expressions.Register((BillingDocumentFileEntity bd) => bd.SumBillableWorkLogsDurationDays(), BillingMessage.SumBillableWorkLogsDurationDays).ForceFormat = "0.00000";
            QueryLogic.Expressions.Register((BillingDocumentFileEntity bd) => bd.TotalCost(), BillingMessage.TotalCost);
            BillingDocumentGraph.Register();
            FileTypeLogic.Register(BillingDocumentFileType.BillingDocument, Starter.GetFileTypeAlgorithm(c => c.BillingDocumentFolder));
            FileTypeLogic.Register(BillingDocumentFileType.BillingDocumentWeak, Starter.GetFileTypeAlgorithm(c => c.BillingDocumentFolder, weakFileReference: true));
        }
    }
}

public class BillingDocumentGraph : Graph<BillingDocumentEntity, BillingDocumentState>
{
    public static void Register()
    {
        GetState = f => f.State;


        new ConstructFromMany<WorkLogEntity>(BillingDocumentOperation.CreateBillingDocument)
        {
            ToStates = { BillingDocumentState.Draft },
            Construct = (bhsLites, args) =>
            {
                var BillableWorkLogs = bhsLites.Chunk(100)
                .SelectMany(c => Database.Query<WorkLogEntity>().Where(bh => c.Contains(bh.ToLite())).ToList()).ToList();

                if (BillableWorkLogs.Any(bh => bh.Billable!.Document != null))
                {
                    var errors = BillableWorkLogs.Where(bh => bh.Billable!.Document != null)
                    .GroupBy(bh => bh.Billable!.Document!).Select(gr => $"{gr.Count()} in {gr.Key}").ToString("\n");

                    throw new InvalidOperationException(BillingMessage.SomeBillableWorkLogsAreAlreadyConnectedToABillingDocument.NiceToString() + "\n" + errors);
                }

                var groups = BillableWorkLogs.GroupBy(bh => bh.Billable!.Order).ToList();

                var creationDate = args.GetArg<DateTime>();

                var result = new List<BillingDocumentEntity>();

                foreach (var gr in groups)
                {
                    var document = new BillingDocumentEntity
                    {
                        StartTime = gr.Min(a => a.Date).MonthStart(),
                        EndTime = gr.Max(a => a.Date).MonthStart().AddMonths(1),
                        Order = gr.Key,
                    }
                    .SetReadonly(a => a.CreationDate, creationDate)
                    .Save();

                    Database.Query<WorkLogEntity>()
                    .Where(bh => gr.Contains(bh))
                    .UnsafeUpdate()
                    .Set(bh => bh.Billable!.Document, bh => document.ToLite())
                    .Execute();

                    result.Add(document);
                }
               
                return result.Only();
            },
        }.Register();

        new Execute(BillingDocumentOperation.Save)
        {
            FromStates = { BillingDocumentState.Draft, BillingDocumentState.SignatureRequested },
            ToStates = { BillingDocumentState.Draft, BillingDocumentState.SignatureRequested },
            CanBeNew = true,
            CanBeModified = true,
            Execute = (bd, _) => { },
        }.Register();

        new Execute(BillingDocumentOperation.Generate)
        {
            FromStates = { BillingDocumentState.Draft },
            ToStates = { BillingDocumentState.Generated },
            CanBeModified = true,
            Execute = (bd, _) =>
            {
                var order = bd.Order.Retrieve();
                if (order.State != OrderState.Active)
                    throw new ApplicationException(OrderMessage.TheOrder0IsNotActiveYet.NiceToString(order));

                var cus = order.Customer.Retrieve();
                if (string.IsNullOrEmpty(cus.NameForBilling))
                    throw new ApplicationException(OrderMessage.Customer0HasNoNameForBilling.NiceToString(cus));

                if (bd.SignatureDate == null)
                {
                    bd.SignatureDate = DateTime.Today.ToDateOnly();
                    bd.Save();
                }

                var groupQuery = bd.BillableWorkLogs()
                    .GroupBy(bl => new { bl.Billable!.OrderPosition, bl.User, bl.User.Entity.Mixin<UserMixin>().SpecialResource });

                var files = groupQuery.Select(gr => new BillingDocumentFileEntity()
                {
                    User = gr.Key.User,
                    OrderPosition = gr.Key.OrderPosition,
                }).ToList();

                bd.GeneratedFiles.AddRange(files);

                bd.GeneratedOn = Clock.Now;
                bd.State = BillingDocumentState.Generated;
                bd.Save();

                bd.ResourceLedgers().UnsafeDelete();

                using (OperationLogic.AllowSave<ResourceLedgerEntity>())
                {
                    groupQuery.Select(gr => new ResourceLedgerEntity
                    {
                        User = gr.Key.User,
                        State = ResourceLedgerState.Draft,
                        OrderPosition = gr.Key.OrderPosition,
                        Date = Clock.Now.ToDateOnly(),
                        BillingDocument = bd.ToLite(),
                        TargetResource =  (Lite<Entity>?)gr.Key.SpecialResource ?? gr.Key.User,
                        TotalHours = gr.Sum(a => a.Duration),
                    }).SaveList();
                }

                foreach (var bdf in bd.GeneratedFiles)
                {
                    var file = order.WordTemplate!.CreateReportFileContent(bdf);
                    bdf.File = new FilePathEmbedded(BillingDocumentFileType.BillingDocument, file.FileName, file.Bytes);
                }

                bd.Save();
            },
        }.Register();

        new Execute(BillingDocumentOperation.Rollback)
        {
            FromStates = { BillingDocumentState.Generated, BillingDocumentState.SignatureRequested, BillingDocumentState.Signed, BillingDocumentState.SentToAccounting },
            ToStates = { BillingDocumentState.Draft, BillingDocumentState.Generated, BillingDocumentState.SignatureRequested, BillingDocumentState.Signed, },
            CanBeModified = true,
            Execute = (bd, _) =>
            {
                switch (bd.State)
                {
                    case BillingDocumentState.Generated:
                        bd.State = BillingDocumentState.Draft;
                        bd.GeneratedFiles.Clear();
                        bd.GeneratedOn = null;
                        break;
                    case BillingDocumentState.SignatureRequested:
                        bd.State = BillingDocumentState.Generated;
                        bd.SignatureRequestedOn = null;
                        break;
                    case BillingDocumentState.Signed:
                        bd.State = BillingDocumentState.SignatureRequested;
                        bd.SignedFiles.Clear();
                        bd.SignedOn = null;
                        break;
                    case BillingDocumentState.SentToAccounting:
                        bd.ResourceLedgers().Where(a => a.State == ResourceLedgerState.Sent).ToList().ForEach(sl => sl.Execute(ResourceLedgerOperation.Rollback));
                        bd.DelimitationLines().Where(a => a.State == DelimitationLineState.Resolved).ToList().ForEach(dl => dl.Execute(DelimitationLineOperation.Rollback));
                        bd.State = BillingDocumentState.Signed;
                        bd.SentToAccountingOn = null;
                        break;
                    default:
                        throw new UnexpectedValueException(bd.State);
                }
                bd.Save();
            },
        }.Register();

        new Execute(BillingDocumentOperation.RequestSignature)
        {
            FromStates = { BillingDocumentState.Generated },
            ToStates = { BillingDocumentState.SignatureRequested },
            CanBeModified = false,
            Execute = (bd, args) => 
            {
                var email = new SignatureEmailModel(bd) { Remarks = args.TryGetArgC<string>() }.CreateEmailMessage().SingleEx();
                email.Attachments.AddRange(bd.GeneratedFiles.Select(gf => new EmailAttachmentEmbedded
                {
                    File = new FilePathEmbedded(BillingDocumentFileType.BillingDocumentWeak, gf.File!)
                }));
                email.SendMail();
                bd.SignatureRequestedOn = Clock.Now;
                bd.State = BillingDocumentState.SignatureRequested;
            },
        }.Register();


        new Execute(BillingDocumentOperation.Sign)
        {
            FromStates = { BillingDocumentState.Generated, BillingDocumentState.SignatureRequested },
            ToStates = { BillingDocumentState.Signed },
            CanBeModified = true,
            Execute = (bd, _) => 
            {
                bd.SignedOn = Clock.Now;
                bd.State = BillingDocumentState.Signed;
            },
        }.Register();

        new Execute(BillingDocumentOperation.SendToAccounting)
        {
            FromStates = { BillingDocumentState.Signed },
            ToStates = { BillingDocumentState.SentToAccounting },
            Execute = (bd, args) =>
            {
                var email = new SendToAccountEmailModel(bd).CreateEmailMessage().SingleEx();
                email.Attachments.AddRange(bd.SignedFiles.Select(f => new EmailAttachmentEmbedded
                {
                    File = new FilePathEmbedded(BillingDocumentFileType.BillingDocumentWeak, f)
                }));

                email.SendMail();

                bd.SentToAccountingOn = Clock.Now;
                bd.State = BillingDocumentState.SentToAccounting;
                
                bd.ResourceLedgers().Where(a=>a.State == ResourceLedgerState.Draft).ToList().ForEach(sl => sl.Execute(ResourceLedgerOperation.Send));

                bd.DelimitationLines().Where(a => a.State == DelimitationLineState.Sent).ToList().ForEach(dl => dl.Execute(DelimitationLineOperation.Resolve));
            },
        }.Register();
       
        new Delete(BillingDocumentOperation.Delete)
        {
            FromStates = { BillingDocumentState.Draft },
            Delete = (bd, _) =>
            {
                bd.BillableWorkLogs()
                .UnsafeUpdate()
                .Set(bh => bh.Billable!.Document, bh => null)
                .Execute();

                bd.ResourceLedgers().UnsafeDelete();

                bd.Delete();
            },

        }.Register();
    }
}
