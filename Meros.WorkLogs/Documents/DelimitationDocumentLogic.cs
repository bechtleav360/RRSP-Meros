using Signum.Excel;
using Signum.Files;
using Signum.Mailing;
using Signum.UserQueries;
using Signum.Authorization;
using Signum.UserAssets;
using System.Globalization;
using Signum.Mailing.Templates;
using Signum.UserAssets.Queries;
using Meros.WorkLogs;

namespace Meros.WorkLogs.Documents;
public static class DelimitationDocumentLogic
{
    static Func<AccountingEmbedded> getAccounting = null!;
    public static AccountingEmbedded AccountingConfig
    {
        get { return getAccounting(); }
    }

    [AutoExpressionField]
    public static IQueryable<DelimitationLineEntity> DelimitationLines(this DelimitationDocumentEntity e) =>
        As.Expression(() => Database.Query<DelimitationLineEntity>().Where(a => a.DelimitationDocument.Is(e)));

    [AutoExpressionField]
    public static IQueryable<WorkLogEntity> BillableWorkLogs(this DelimitationDocumentEntity e) =>
        As.Expression(() => Database.Query<WorkLogEntity>().Where(wl => wl.Billable!.DelimitationDocument.Is(e)));

    [AutoExpressionField]
    public static int? CostCenter(this DelimitationLineEntity e) => 
        As.Expression(() => e.User.InDB(u => u.Mixin<UserBillingMixin>().SpecialResource) != null ? 376 : (int?)null);

    [AutoExpressionField]
    public static string? Unit(this DelimitationLineEntity e) => As.Expression(() => "Std.");

    public static void Start(SchemaBuilder sb, 
        IFileTypeAlgorithm delimitationDocumentFolder, 
        Func<AccountingEmbedded> getAccountingConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            getAccounting = getAccountingConfig;

            sb.Include<DelimitationDocumentEntity>()
                .WithExpressionTo(e => e.DelimitationLines())
                .WithExpressionTo(e => e.BillableWorkLogs())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Month,
                    e.CreatedBy,
                    e.State,
                    e.GeneratedOn,
                });
            
            QueryLogic.Expressions.Register((DelimitationLineEntity e) => e.CostCenter());
            QueryLogic.Expressions.Register((DelimitationLineEntity e) => e.Unit());

            EmailModelLogic.RegisterEmailModel<SendDeliminationToAccountEmailModel>(() => new EmailTemplateEntity
            {
                DisableAuthorization = true,
                Recipients =
                {
                    new EmailTemplateRecipientEmbedded
                    {
                        Kind = EmailRecipientKind.To,
                        Token = new QueryTokenEmbedded($"Entity.{nameof(DelimitationDocumentEntity.CreatedBy)}.{nameof(UserEntity.EmailOwnerData)}"),
                    }
                },

                Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
                {
                    Subject = "@[Month:MMMM yyyy]",
                    Text = Encoding.UTF8.GetString(typeof(DelimitationDocumentLogic).Assembly.GetManifestResourceStream("Meros.WorkLogs.Documents.DelimitationDocumentEmail.html")!.ReadAllBytes()),
                }).ToMList()
            });
            FileTypeLogic.Register(DelimitationDocumentFileType.DelimitationDocument, delimitationDocumentFolder);

            DelimitationDocumentGraph.Register();
        }
    }

    public class DelimitationDocumentGraph : Graph<DelimitationDocumentEntity, DelimitationDocumentState>
    {
        public static void Register()
        {
            GetState = p => p.State;

            new ConstructFromMany<WorkLogEntity>(DelimitationDocumentOperation.CreateDelimitaionDocument)
            {
                ToStates = { DelimitationDocumentState.Draft },
                Construct = (bhsLites, args) =>
                {                    
                    var workLogs = bhsLites.Chunk(100)
                    .SelectMany(ch => Database.Query<WorkLogEntity>().Where(bh => ch.Contains(bh.ToLite())).ToList()).ToList();

                    if(workLogs.Any(bl => bl.Billable == null))
                    {
                        throw new InvalidOperationException(DelimitationDocumentMessage.SomeWorkLogsAreNotBillable.NiceToString() + "\n" + workLogs.Where(a => a.Billable == null).ToString(" "));
                    }

                    if (workLogs.Any(bh => bh.Billable!.DelimitationDocument != null))
                    {
                        var errors = workLogs.Where(bh => bh.Billable!.DelimitationDocument != null)
                        .GroupBy(bh => bh.Billable!.DelimitationDocument!).Select(gr => $"{gr.Count()} in {gr.Key}").ToString("\n");

                        throw new InvalidOperationException(DelimitationDocumentMessage.SomeBillableWorkLogsAreAlreadyConnectedToADelimitationDocument.NiceToString() + "\n" + errors);
                    }

                    var month = workLogs.Select(a => a.Date.MonthStart()).Distinct().SingleEx(() => DelimitationDocumentMessage.BillableWorkLogMonth.NiceToString());

                    var dd = new DelimitationDocumentEntity
                    {
                        Month = month,
                        State = DelimitationDocumentState.Draft,
                        CreatedBy = UserEntity.Current,
                    }.Save();

                    foreach (var ch in bhsLites.Chunk(100))
                    {
                        Database.Query<WorkLogEntity>().Where(bh => ch.Contains(bh.ToLite())).UnsafeUpdate(bl => bl.Billable!.DelimitationDocument, bl => dd.ToLite());
                    }

                    return dd;
                },
            }.Register();

            new Execute(DelimitationDocumentOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                FromStates = { DelimitationDocumentState.Draft },
                ToStates = { DelimitationDocumentState.Draft },
                Execute = (e, _) => { },
            }.Register();

            new Execute(DelimitationDocumentOperation.Generate)
            {
                CanExecute = (e) => e.BillableWorkLogs().Any() ? null : DelimitationDocumentMessage.ThereIsNotAnyBillableWorkLogToGenerateDelimitationLines.NiceToString(),
                FromStates = {DelimitationDocumentState.Draft},
                ToStates = {DelimitationDocumentState.Generated},
                Execute = (e, _) => {
                    var userQuery = AccountingConfig.DelimitationDocumentUserQuery;

                    if (userQuery == null)
                        throw new InvalidOperationException(DelimitationDocumentMessage.DelimitationUserQueryIsNotDefinedInApplicationConfiguration.NiceToString());

                    e.SetReadonly(e => e.GeneratedOn,Clock.Now);
                    e.State = DelimitationDocumentState.Generated;

                    var result = e.BillableWorkLogs()
                        .GroupBy(bl => new { bl.Billable!.OrderPosition, bl.User })
                        .Select(gr => new DelimitationLineEntity
                        {
                            DelimitationDocument = e.ToLite(),
                            User = gr.Key.User,
                            OrderPosition = gr.Key.OrderPosition,
                            State = DelimitationLineState.Draft,
                            SumHours = gr.Sum(bl => bl.Duration)
                        }).ToList();

                    using (OperationLogic.AllowSave<DelimitationLineEntity>())
                        result.SaveList();                   

                    using (CultureInfoUtils.ChangeBothCultures(CultureInfo.GetCultureInfo("de-DE")))
                    using (CurrentEntityConverter.SetCurrentEntity(e))
                    {
                        var uqEntity = userQuery.RetrieveAndRemember();
                        QueryRequest request = UserQueryLogic.ToQueryRequest(userQuery.RetrieveAndRemember(), ignoreHidden: true);

                        var title = e.ToString();
                        var fileName = $"{e.GetType().NiceName()} {e}.xlsx";

                        var bytes = ExcelLogic.ExecutePlainExcel(request, title);

                        e.ExcelAttachment = FilePathEmbeddedLogic.SaveFile(new FilePathEmbedded(EmailFileType.Attachment, fileName, bytes));
                    }

                    e.Save();
                },
            }.Register();

            new Execute(DelimitationDocumentOperation.Send)
            {
                FromStates = { DelimitationDocumentState.Generated},
                ToStates = { DelimitationDocumentState.Sent },
                Execute = (e, _) => {
                    var email = new SendDeliminationToAccountEmailModel(e).CreateEmailMessage().SingleEx();
                    email.WithAttachment(e.ExcelAttachment!);
                    email.SendMail();

                    e.State = DelimitationDocumentState.Sent;

                    e.DelimitationLines().ToList().ForEach(line => line.Execute(DelimitationLineOperation.Send));                    
                },
            }.Register();

            new Execute(DelimitationDocumentOperation.Rollback)
            {
                FromStates = { DelimitationDocumentState.Sent, DelimitationDocumentState.Generated},
                ToStates = { DelimitationDocumentState.Draft},
                Execute = (e, _) => {
                    e.State = DelimitationDocumentState.Draft;
                    e.SetReadonly(e => e.GeneratedOn, null);

                    e.DelimitationLines().UnsafeDelete();
                },
            }.Register();

            new Delete(DelimitationDocumentOperation.Delete)
            {
                FromStates = {DelimitationDocumentState.Draft},

                Delete = (e, _) => {
                    e.DelimitationLines().UnsafeDelete();
                    e.BillableWorkLogs().UnsafeUpdate(bl => bl.Billable!.DelimitationDocument, bl => null);
                    e.Delete();
                }
            }.Register();
        }
    }
}

public class SendDeliminationToAccountEmailModel : EmailModel<DelimitationDocumentEntity>
{
    public string? Remarks { get; set; }

    public SendDeliminationToAccountEmailModel(DelimitationDocumentEntity entity) : base(entity)
    {
    }
}
