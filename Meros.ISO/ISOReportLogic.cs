using Meros.Project;
using Meros.Project.Orders;
using Meros.WorkLogs;
using Signum.Authorization;
using Signum.Scheduler;

namespace Meros.ISO;

public static class ISOReportLogic
{
    [AutoExpressionField]
    public static bool HasNotUpdatedIsoReport(this ProjectEntity e) => As.Expression(() => e.Mixin<ProjectIsoMixin>().ISO9001Settings!.ISO9001ProjectType != ISO9001ProjectType.NoISO9001Project &&       
        !Database.Query<ISOReportEntity>().Any(i => i.Project.Is(e) && Clock.Today.AddMonths(-6) < i.ReportDate));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(ProjectIsoMixin));

            sb.Include<ISOReportEntity>()
                .WithDelete(ISOReportOperation.Delete)
                .WithUniqueIndex(e => new {e.Project, e.ReportDate })
                .WithUniqueIndex(a => a.Project, a => a.IsLast == true)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.ReportDate,
                    e.Project,
                    e.NavisionNumber,
                    e.IsoDocuments, 
                    e.IsoFolder,
                    e.FileLocationLink,
                    e.ISOCompliant,
                    e.CreatedBy,
                });

            QueryLogic.Expressions.Register((ProjectEntity p) => p.HasNotUpdatedIsoReport(), ProjectMessage.OldISOReportOlderThan6Month);

            sb.Schema.EntityEvents<ISOReportEntity>().PreUnsafeDelete += query =>
            {
                var projects = query.Select(isr => isr.Project).Distinct().ToList();

                return new Disposable(() =>
                {
                    foreach (var item in projects)
                    {
                        FixIsLast(item);
                    }
                });
            };

            SimpleTaskLogic.Register(ProjectIsoTask.SetIsoSetting, stc =>
            {

                Database.Query<ProjectEntity>().Where(p => p.State == ProjectState.Active).ToList().ForEach(project => 
                { 
                    if(project.Mixin<ProjectIsoMixin>().ISO9001Settings == null)
                    {
                        project.Mixin<ProjectIsoMixin>().ISO9001Settings = new ISO9001SettingsEmbedded();
                        project.Mixin<ProjectIsoMixin>().ISO9001Settings!.IsAgile = true;
                    }
                    
                    project.Mixin<ProjectIsoMixin>().ISO9001Settings!.HasMoreThanTwoMembers = project.ProjectMembers()
                        .Where(pm => !pm.Deleted && pm.User.Entity.WorkLogs().Any(wl => wl.Billable!.OrderPosition.Entity.Type == Project.Orders.OrderPositionType.Billable)).Count() > 2;
                    
                    project.Mixin<ProjectIsoMixin>().ISO9001Settings!.IsMoreThan40KService = project.OrdersPositions()
                        .Where(op => op.Type == OrderPositionType.Billable).Sum(op => op.TotalPrice) > 40000;

                    using (OperationLogic.AllowSave<ProjectEntity>())
                        project.Save();
                });
                
                return null;
            });

            ISOReportGraph.Register();
        }
    }

    public class ISOReportGraph : Graph<ISOReportEntity>
    {
        public static void Register()
        {
            new ConstructFrom<ProjectEntity>(ISOReportOperation.CreateIsoReportFromProject)
            {
                Construct = (proj, args) =>
                {                  
                    var last = Database.Query<ISOReportEntity>()
                    .Where(a => a.Project.Is(proj))
                    .OrderByDescending(a => a.ReportDate)
                    .FirstOrDefault();

                    if (last != null)
                        return last.ConstructFrom(ISOReportOperation.Clone);

                    return new ISOReportEntity
                    {
                        ReportDate = Clock.Today,
                        CreatedBy = UserEntity.Current,

                        Project = proj.ToLite(),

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

                    Project = e.Project,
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

    static void FixIsLast(Lite<ProjectEntity> proj)
    {
        var query = Database.Query<ISOReportEntity>()
            .Where(a => a.Project.Is(proj));

        query.Where(a => query.Any(b => a.ReportDate < b.ReportDate))
            .UnsafeUpdate(a => a.IsLast, a => false);

        query.Where(a => !query.Any(b => a.ReportDate < b.ReportDate))
            .UnsafeUpdate(a => a.IsLast, a => true);
    }

    static void FixIsLastEntity(ISOReportEntity e)
    {
        var query = Database.Query<ISOReportEntity>()
        .Where(a => a.Project.Is(e.Project));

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
