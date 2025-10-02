using Meros.Project;
using Meros.Project.Orders;
using Meros.WorkLogs;
using Signum.Authorization;
using Signum.Scheduler;

namespace Meros.ISO;

public static class ISOReportLogic
{
    [AutoExpressionField]
    public static bool HasNotUpdatedIsoReport(this OrderProjectEntity e) => 
        As.Expression(() => e.Mixin<OrderProjectIsoMixin>().ISO9001Settings!.ISO9001ProjectType != ISO9001ProjectType.NoISO9001Project &&       
            !Database.Query<ISOReportEntity>().Any(i => i.OrderProject.Is(e) && Clock.Today.AddMonths(-6) < i.ReportDate));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(OrderProjectIsoMixin));
            MixinDeclarations.AssertDeclared(typeof(OrderProjectEntity), typeof(OrderProjectIsoMixin));
            MixinDeclarations.AssertDeclared(typeof(DomainRoleEntity), typeof(DomainRoleIsoMixin));

            sb.Include<ISOReportEntity>()
                .WithDelete(ISOReportOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.ReportDate,
                    e.OrderProject,
                    e.NavisionNumber,
                    e.ISODocuments, 
                    e.ISOFolder,
                    e.FileLocationLink,
                    e.ISOCompliant,
                    e.CreatedBy,
                });

            QueryLogic.Expressions.Register((OrderProjectEntity p) => p.HasNotUpdatedIsoReport(), ProjectMessage.OldISOReportOlderThan6Month);

            sb.Schema.EntityEvents<ISOReportEntity>().PreUnsafeDelete += query =>
            {
                var orders = query.Select(isr => isr.OrderProject).Distinct().ToList();

                return new Disposable(() =>
                {
                    foreach (var item in orders)
                    {
                        FixIsLast(item!);
                    }
                });
            };

            SimpleTaskLogic.Register(OrderProjectIsoTask.SetISOSetting, stc =>
            {

                Database.Query<OrderProjectEntity>().Where(p => p.State == OrderState.Active).ToList().ForEach(order => 
                { 
                    if(order.Mixin<OrderProjectIsoMixin>().ISO9001Settings == null)
                    {
                        order.Mixin<OrderProjectIsoMixin>().ISO9001Settings = new ISO9001SettingsEmbedded();
                        order.Mixin<OrderProjectIsoMixin>().ISO9001Settings!.IsAgile = true;
                    }
                    
                    order.Mixin<OrderProjectIsoMixin>().ISO9001Settings!.HasMoreThanTwoMembers = order.BillableWorkLogs().GroupBy(wl => wl.User).Count() > 2;
                    
                    order.Mixin<OrderProjectIsoMixin>().ISO9001Settings!.IsMoreThan40KService = order.OrderPositions()
                        .Where(op => op.Type.Type == OrderPositionType.Billable).Sum(op => op.TotalPrice) > 40000;

                    using (OperationLogic.AllowSave<OrderProjectEntity>())
                        order.Save();
                });
                
                return null;
            });

            ISOReportGraph.Register();
        }
    }

    public static void RegisterTypeConditions()
    {
        DomainRoleLogic.RegisterDomains<ISOReportEntity>(iso => iso.OrderProject!.Entity.Projects, dr => dr.Mixin<DomainRoleIsoMixin>().Iso);
        DomainRoleLogic.RegisterDomains<CommunicationLetterEntity>(cl => cl.OrderProject!.Entity.Projects, dr => dr.Mixin<DomainRoleIsoMixin>().Iso);

        DomainRoleLogic.RegisterDomainDomains<DocumentQMEntity>(d => (Lite<ProjectEntity>)d.Source, d => ((Lite<OrderProjectEntity>)d.Source).Entity.Projects, dr => dr.Mixin<DomainRoleIsoMixin>().DocumentQM, PropertyRoute.Root(typeof(ProjectEntity)));
        DomainRoleLogic.RegisterDomainDomains<DocumentQMCommentEntity>(d => (Lite<ProjectEntity>)d.Document.Entity.Source, d => ((Lite<OrderProjectEntity>)d.Document.Entity.Source).Entity.Projects, dr => dr.Mixin<DomainRoleIsoMixin>().DocumentQM, PropertyRoute.Root(typeof(ProjectEntity)));
        DomainRoleLogic.RegisterDomainDomains<DocumentQMCriteriaEntity>(d => (Lite<ProjectEntity>)d.Document.Entity.Source, d => ((Lite<OrderProjectEntity>)d.Document.Entity.Source).Entity.Projects, dr => dr.Mixin<DomainRoleIsoMixin>().DocumentQM, PropertyRoute.Root(typeof(ProjectEntity)));
    }

    public class ISOReportGraph : Graph<ISOReportEntity>
    {
        public static void Register()
        {
            new ConstructFrom<OrderProjectEntity>(ISOReportOperation.CreateISOReportFromOrderProject)
            {
                Construct = (order, args) =>
                {                  
                    var last = Database.Query<ISOReportEntity>()
                    .Where(a => a.OrderProject.Is(order))
                    .OrderByDescending(a => a.ReportDate)
                    .FirstOrDefault();

                    if (last != null)
                        return last.ConstructFrom(ISOReportOperation.Clone);

                    return new ISOReportEntity
                    {
                        ReportDate = Clock.Today,
                        CreatedBy = UserEntity.Current,
                        OrderProject = order.ToLite(),                        

                        OfferingGroupFolder = new ISODocumentEmbedded(),
                        ReportingGroupFolder = new ISODocumentEmbedded(),
                        ConfigurationGroupFolder = new ISODocumentEmbedded(),
                        LogisticGroupFolder = new ISODocumentEmbedded(),
                        PlanningGroupFolder = new ISODocumentEmbedded(),

                        OfferOrCalculation = new ISODocumentEmbedded(),
                        Order = new ISODocumentEmbedded(),
                        Sample2ChangeProcedure = new ISODocumentEmbedded(),                        
                        ProofOfPerformance = new ISODocumentEmbedded(),
                        KickOffOrInitialSprintPlanning = new ISODocumentEmbedded(),
                        BacklogReference = new ISODocumentEmbedded(),
                        ListOfContactPersons = new ISODocumentEmbedded(),
                    };
                }
            }.Register();

            new ConstructFrom<ISOReportEntity>(ISOReportOperation.Clone)
            {
                Construct = (e, _) => new ISOReportEntity
                {
                    ReportDate = Clock.Today,
                    CreatedBy = UserEntity.Current,

                    OrderProject = e.OrderProject,
                    NavisionNumber = e.NavisionNumber,
                    FileLocationLink = e.FileLocationLink,

                    OfferingGroupFolder = getFromLast(e.OfferingGroupFolder),
                    ReportingGroupFolder = getFromLast(e.ReportingGroupFolder),
                    ConfigurationGroupFolder = getFromLast(e.ConfigurationGroupFolder),
                    LogisticGroupFolder = getFromLast(e.LogisticGroupFolder),
                    PlanningGroupFolder = getFromLast(e.PlanningGroupFolder),

                    OfferOrCalculation = getFromLast(e.OfferOrCalculation),
                    Order = getFromLast(e.Order),
                    Sample2ChangeProcedure = getFromLast(e.Sample2ChangeProcedure),
                    ProofOfPerformance = getFromLast(e.ProofOfPerformance),
                    KickOffOrInitialSprintPlanning = getFromLast(e.KickOffOrInitialSprintPlanning),
                    BacklogReference = getFromLast(e.BacklogReference),
                    ListOfContactPersons = getFromLast(e.ListOfContactPersons),
                },
            }.Register();

            new Execute(ISOReportOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    FixIsLastEntity(e);
                },
            }.Register();

        }
    }

    private static ISODocumentEmbedded getFromLast(ISODocumentEmbedded e )
    {
        return new ISODocumentEmbedded { LastStatus = e.Status, Status = e.Status, Comment = e.Comment };
    }

    static void FixIsLast(Lite<OrderProjectEntity> order)
    {
        var query = Database.Query<ISOReportEntity>()
            .Where(a => a.OrderProject.Is(order));

        query.Where(a => query.Any(b => a.ReportDate < b.ReportDate))
            .UnsafeUpdate(a => a.IsLast, a => false);

        query.Where(a => !query.Any(b => a.ReportDate < b.ReportDate))
            .UnsafeUpdate(a => a.IsLast, a => true);
    }

    static void FixIsLastEntity(ISOReportEntity e)
    {
        var query = Database.Query<ISOReportEntity>()
        .Where(a => a.OrderProject.Is(e.OrderProject));

        if (e.IsNew)
        {
            e.SetReadonly(a => a.IsLast, !query.Any(a => e.ReportDate < a.ReportDate));

            if (e.IsLast)
                query.UnsafeUpdate(a => a.IsLast, a => false);

            e.Save();
        }
        else
        {
            var isLast = !query.Any(a => !a.Is(e) && e.ReportDate < a.ReportDate);

            if (isLast != e.IsLast)
            {
                if (isLast)
                {
                    query.UnsafeUpdate(a => a.IsLast, a => false);
                }

                e.SetReadonly(_ => _.IsLast, isLast);
                e.Save();

                if (!isLast)
                {
                    query.OrderByDescending(a => a.ReportDate)
                    .Take(1)
                    .UnsafeUpdate(a => a.IsLast, a => true);
                }
            }
        }
    }

}
