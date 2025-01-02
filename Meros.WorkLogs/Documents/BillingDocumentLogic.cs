using Aspose.Pdf;
using DocumentFormat.OpenXml.Wordprocessing;
using Meros.Project.Orders;
using Meros.Project;
using Signum.Authorization;
using Signum.Files;
using Signum.Mailing;
using Signum.Word;
using System.IO;
using Meros.WorkLogs;
using Meros.Tasks;

namespace Meros.WorkLogs.Documents;

public static class BillingDocumentLogic
{
    [AutoExpressionField]
    public static DateTime? LastActionDate(this BillingDocumentEntity bd) => As.Expression(() =>
        bd == null ? null :
        bd.State == BillingDocumentState.Draft ? bd.CreationDate :
        bd.State == BillingDocumentState.Generated ? bd.GeneratedOn :
        bd.State == BillingDocumentState.SignatureRequested ? bd.SignatureRequestedOn :
        bd.State == BillingDocumentState.Signed ? bd.SignedOn :
        bd.State == BillingDocumentState.SentToAccounting ? bd.SentToAccountingOn :
        (DateTime?)null);

    [AutoExpressionField]
    public static string BillingName(this UserEntity u) => As.Expression(() => u.Mixin<UserWorkLogMixin>().DLNName ?? $"{u.Mixin<UserProjectMixin>().LastName}, {u.Mixin<UserProjectMixin>().FirstName}");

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


    public static void Start(SchemaBuilder sb,
        IFileTypeAlgorithm billingDocumentFolder,
        IFileTypeAlgorithm billingDocumentWeak)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(WordTemplateEntity), typeof(OrderTemplateMixin));
            MixinDeclarations.AssertDeclared(typeof(OrderProjectEntity), typeof(OrderDocumentMixin));

            sb.Include<BillingDocumentEntity>()
                .WithExpressionTo(bd => bd.BillableWorkLogs())
                .WithVirtualMList(bd => bd.GeneratedFiles, f => f.BillingDocument)
                .WithQuery(() => DynamicQueryCore.Auto(
                    from e in Database.Query<BillingDocumentEntity>()
                    select new
                    {
                        Entity = e,
                        e.Id,
                        e.StartTime,
                        e.EndTime,
                        e.State,
                        LastActionDate = e.LastActionDate(),
                        e.Order,
                        e.Order.Entity.Customer,
                    }).ColumnDisplayName(a => a.LastActionDate, () => BillingMessage.LastActionDate.NiceToString()));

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

            QueryLogic.Expressions.Register((UserEntity u) => u.BillingName(), BillingMessage.BillingName);
            QueryLogic.Expressions.Register((BillingDocumentFileEntity bd) => bd.SumBillableWorkLogsDuration(), BillingMessage.SumBillableWorkLogsDuration);
            QueryLogic.Expressions.Register((BillingDocumentFileEntity bd) => bd.SumBillableWorkLogsDurationDays(), BillingMessage.SumBillableWorkLogsDurationDays).ForceFormat = "0.00000";
            QueryLogic.Expressions.Register((BillingDocumentFileEntity bd) => bd.TotalCost(), BillingMessage.TotalCost);
            QueryLogic.Expressions.Register((BillingDocumentEntity bd) => bd.LastActionDate(), BillingMessage.LastActionDate);
            BillingDocumentGraph.Register();
            FileTypeLogic.Register(BillingDocumentFileType.BillingDocument, billingDocumentFolder);
            FileTypeLogic.Register(BillingDocumentFileType.BillingDocumentWeak, billingDocumentWeak);
        }
    }

    public static FileContent CombineDocuments(List<Lite<BillingDocumentEntity>> documents)
    {
        Aspose.Pdf.Document result = new Aspose.Pdf.Document();

        var list = Database.RetrieveList(documents);

        var fileName = (list.Only()?.ToString() ?? list.Select(a => a.Order).Distinct().Only()?.ToString() ?? $"Combined Billable Documents").RemoveChars(Path.GetInvalidFileNameChars()) + ".pdf";

        foreach (var item in list)
        {
            if (item.State == BillingDocumentState.Draft)
                item.Execute(BillingDocumentOperation.Generate);

            foreach (var gf in item.GeneratedFiles)
            {
                var bytes = gf.File!.GetByteArray();

                result.Pages.AddAllPages(bytes);
            }
        }

        return new FileContent(fileName, result.ToBytes());
    }

    private static void AddAllPages(this Aspose.Pdf.PageCollection pages, byte[] mainBytes)
    {
        using (HeavyProfiler.Log("AddAllPages"))
        {
            var mainDoc = new Aspose.Pdf.Document(new MemoryStream(mainBytes));
            pages.Add(mainDoc.Pages);
        }
    }

    public static byte[] ToBytes(this Aspose.Pdf.Document result)
    {
        return new MemoryStream().Using(outMs =>
        {
            result.Save(outMs, Aspose.Pdf.SaveFormat.Pdf);
            outMs.Seek(0, SeekOrigin.Begin);
            return outMs.ToArray();
        });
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

                if (BillableWorkLogs.Any(bh => bh.State != WorkLogState.Approved))
                    throw new InvalidOperationException(BillingMessage.SomeWorkLogsAreNotApproved.NiceToString());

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
                    .GroupBy(bl => new { bl.Billable!.OrderPosition, bl.User, bl.User.Entity.Mixin<UserWorkLogMixin>().SpecialResource });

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
                        TargetResource = (Lite<Entity>?)gr.Key.SpecialResource ?? gr.Key.User,
                        TotalHours = gr.Sum(a => a.Duration),
                    }).SaveList();
                }

                foreach (var bdf in bd.GeneratedFiles)
                {
                    var file = order.Mixin<OrderDocumentMixin>().WordTemplate!.CreateReportFileContent(bdf);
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
                        using (AuthLogic.Disable())
                        {
                            bd.ResourceLedgers().Where(a => a.State == ResourceLedgerState.Sent).ToList().ForEach(sl => sl.Execute(ResourceLedgerOperation.Rollback));
                            bd.DelimitationLines().Where(a => a.State == DelimitationLineState.Resolved).ToList().ForEach(dl => dl.Execute(DelimitationLineOperation.Rollback));
                        }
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
                using (AuthLogic.Disable())
                {
                    bd.ResourceLedgers().Where(a => a.State == ResourceLedgerState.Draft).ToList().ForEach(sl => sl.Execute(ResourceLedgerOperation.Send));

                    bd.DelimitationLines().Where(a => a.State == DelimitationLineState.Sent).ToList().ForEach(dl => dl.Execute(DelimitationLineOperation.Resolve));
                }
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
