using Meros.WorkLogs;

namespace Meros.WorkLogs.Documents;
public static class DelimitationLineLogic
{
    [AutoExpressionField]
    public static DelimitationLineEntity? DelimitationLine(this WorkLogEntity e) =>
        As.Expression(() => Database.Query<DelimitationLineEntity>()
        .SingleOrDefaultEx(a => a.User.Is(e.User) && a.DelimitationDocument.Entity.Month == e.Date.MonthStart() && 
        a.OrderPosition.Is(e.Billable!.OrderPosition)));

    [AutoExpressionField]
    public static IQueryable<DelimitationLineEntity> DelimitationLines(this BillingDocumentEntity doc) =>
        As.Expression(() => Database.Query<BillingDocumentFileEntity>().Where(a => a.BillingDocument.Is(doc)).SelectMany(gf =>
         Database.Query<DelimitationLineEntity>()
         .Where(a => doc.StartTime <= a.DelimitationDocument.Entity.Month && a.DelimitationDocument.Entity.Month < doc.EndTime && gf.OrderPosition.Entity.Is(a.OrderPosition) && gf.User.Is(a.User))
        ));

    [AutoExpressionField]
    public static decimal TotalCost(this DelimitationLineEntity e) => As.Expression(() => e.SumHours * e.OrderPosition.InDB(o => o.PricePerHour ?? 0));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<DelimitationLineEntity>()
                .WithUniqueIndex(a => new { a.DelimitationDocument, a.User, a.OrderPosition })
                .WithExpressionFrom((BillingDocumentEntity bd) => bd.DelimitationLines())
                .WithSave(DelimitationLineOperation.Save)
                .WithDelete(DelimitationLineOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.DelimitationDocument,
                    e.OrderPosition,
                    e.User,
                    e.SumHours,
                });

            QueryLogic.Expressions.Register((WorkLogEntity bl) => bl.DelimitationLine(), () => typeof(DelimitationLineEntity).NiceName());
            QueryLogic.Expressions.Register((DelimitationLineEntity dl) => dl.TotalCost()).Do(a => { a.ForceUnit = "€"; a.ForceFormat = "N2"; });

            DelimitationLineGraph.Register();
        }
    }

    public class DelimitationLineGraph : Graph<DelimitationLineEntity, DelimitationLineState>
    {
        public static void Register()
        {
            GetState = p => p.State;

            new Execute(DelimitationLineOperation.Send)
            {
                FromStates = { DelimitationLineState.Draft},
                ToStates = { DelimitationLineState.Sent },
                Execute = (e, _) => {
                    e.State = DelimitationLineState.Sent;
                },
            }.Register();

            new Execute(DelimitationLineOperation.Resolve)
            {
                FromStates = { DelimitationLineState.Sent},
                ToStates = { DelimitationLineState.Resolved},
                Execute = (e, _) => {
                    e.State = DelimitationLineState.Resolved;
                },
            }.Register();

            new Execute(DelimitationLineOperation.Rollback)
            {
                FromStates = { DelimitationLineState.Resolved },
                ToStates = { DelimitationLineState.Sent },
                Execute = (e, _) => {
                    e.State = DelimitationLineState.Sent;
                },
            }.Register();
        }
    }
}
