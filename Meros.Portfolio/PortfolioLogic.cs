using DocumentFormat.OpenXml.EMMA;
using Meros.Project;
using Meros.Project.Orders;
using Meros.ProjectStatusReport;
using Meros.Protocol;
using Meros.Risk;
using Meros.Stakeholder;
using Meros.Tasks;
using Meros.WorkLogs.Scripts;
using Signum.Alerts;
using Signum.Authorization;

namespace Meros.Portfolio;

public static class PortfolioLogic
{
    [AutoExpressionField]
    public static ProjectProgressType? Status(this PortfolioEntity e) =>
        As.Expression(() => e.Projects.Any(p => p.Project is Lite<ProjectEntity> && ((Lite<ProjectEntity>)p.Project).Entity.LastProjectStatusReport() != null) ? 
            (ProjectProgressType?)(int)Math.Round(e.Projects.Where(p => p.Project is Lite<ProjectEntity>).Average(p => (int)((Lite<ProjectEntity>)p.Project).Entity.LastProjectStatusReport()!.OverallProgress.Status)) : null);

    [AutoExpressionField]
    public static decimal? Budget(this PortfolioEntity e) =>
        As.Expression(() => e.Projects.Where(p => p.Project is Lite<ProjectEntity>)
            .Sum(p => ((Lite<ProjectEntity>)p.Project).Entity.LastProjectStatusReport()!.ConsumedCost!.MaxCost));

    [AutoExpressionField]
    public static decimal Consumed(this PortfolioEntity e) =>
        As.Expression(() => e.Projects.Where(p => p.Project is Lite<ProjectEntity>)
            .Sum(p => ((Lite<ProjectEntity>)p.Project).Entity.LastProjectStatusReport()!.ConsumedCost!.ConsumedCost));

    [AutoExpressionField]
    public static decimal? Remained(this PortfolioEntity e) =>
        As.Expression(() => e.Budget() - e.Consumed());

    [AutoExpressionField]
    public static decimal? Progress(this PortfolioEntity e) =>
        As.Expression(() => e.Budget() == 0 ? null : e.Projects.Where(p => p.Project is Lite<ProjectEntity>)
            .Sum(p => ((Lite<ProjectEntity>)p.Project).Entity.LastProjectStatusReport()!.OverallProgress!.Progress * ((Lite<ProjectEntity>)p.Project).Entity.LastProjectStatusReport()!.ConsumedCost!.MaxCost) / e.Budget());

    [AutoExpressionField]
    public static ProjectProgressType? Risk(this PortfolioEntity e) =>
        As.Expression(() => e.Projects.Any(p => p.Project is Lite<ProjectEntity> && ((Lite<ProjectEntity>)p.Project).Entity.LastProjectStatusReport() != null) ? 
            (ProjectProgressType?)(int)Math.Round(e.Projects.Where(p => p.Project is Lite<ProjectEntity>)
                .Average(p => (int)((Lite<ProjectEntity>)p.Project).Entity.LastProjectStatusReport()!.RisksAndIssues.Status)) : null);

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> BechtleContacts(this FunnelEntryEntity e) =>
        As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Project.Is(e) && s.ContactGroup == StakeholderContactGroup.Bechtle));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> CustomerContacts(this FunnelEntryEntity e) =>
    As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Project.Is(e) && s.ContactGroup == StakeholderContactGroup.Customer));

    [AutoExpressionField]
    public static IQueryable<StakeholderEntity> SupplierContacts(this FunnelEntryEntity e) =>
    As.Expression(() => Database.Query<StakeholderEntity>().Where(s => s.Project.Is(e) && s.ContactGroup == StakeholderContactGroup.Supplier));

    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> PortfolioAsRisk(this RiskCategoryTableEntity e) =>
    As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.Mixin<ProjectRiskMixin>().RiskManagement!.RiskCategoryTable.Is(e)));

    [AutoExpressionField]
    public static IQueryable<PortfolioEntity> PortfolioAsChance(this RiskCategoryTableEntity e) =>
        As.Expression(() => Database.Query<PortfolioEntity>().Where(a => a.Mixin<ProjectRiskMixin>().RiskManagement!.ChanceCategoryTable.Is(e)));


    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(PortfolioEntity), typeof(ProjectRiskMixin));

            sb.Include<PortfolioEntity>()
                  .WithSave(PortfolioOperation.Save)
                  .WithDelete(PortfolioOperation.Delete)
                  .WithUniqueIndexMList(p => p.SteeringCommittee, sc => new { sc.Parent, sc.Element.Member})
                  .WithUniqueIndexMList(p => p.SteeringCommittee, sc => new { sc.Parent, sc.Element.IsChair }, sc => sc.Element.IsChair)
                  .WithUniqueIndexMList(p => p.SteeringCommittee, sc => new { sc.Parent, sc.Element.IsManager }, sc => sc.Element.IsManager)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Responsible
                  });

            QueryLogic.Expressions.Register((RiskCategoryTableEntity e) => e.PortfolioAsRisk());
            QueryLogic.Expressions.Register((RiskCategoryTableEntity e) => e.PortfolioAsChance());

            sb.Include<PortfolioEvaluationCriteriaEntity>()
                  .WithSave(PortfolioEvaluationCriteriaOperation.Save)
                  .WithDelete(PortfolioEvaluationCriteriaOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Dimension,
                  });


            sb.Include<ProjectCategoryEntity>()
                  .WithSave(ProjectCategoryOperation.Save)
                  .WithDelete(ProjectCategoryOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name
                  });

            QueryLogic.Queries.Register(PortfolioQuery.PortfolioProjectStatusReports, () =>
                from ms in QueryTimeSeriesLogic.GetDatesInRange(Clock.Now.MonthStart().AddYears(-1), Clock.Now.MonthStart(), TimeSeriesUnit.Month.ToString(), 1)
                from p in Database.Query<PortfolioEntity>()
                from pro in p.Projects
                let lastSR = ((Lite<ProjectEntity>)pro.Project).Entity.StatusReports().Where(a => a.ReportDate < ms.Date.ToDateOnly().AddMonths(1)).OrderByDescending(a=>a.ReportDate).FirstOrDefault()
                select new
                {
                    Entity = lastSR,
                    Portfolio = p,
                    PortfolioProject = pro,
                    Month = ms.Date.ToDateOnly(),
                });

            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Status());
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Budget());
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Consumed());
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Progress()).Do(p => p.ForceFormat = "p");
            QueryLogic.Expressions.Register((PortfolioEntity e) => e.Risk());

            sb.Include<FunnelEntryEntity>()
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Status,
                      e.RiskAssessment,
                      e.Priority,
                      ShortCuts = e.Id
                  });
            FunnelEntryGraph.Register();
         
            QueryLogic.Expressions.Register((FunnelEntryEntity e) => e.BechtleContacts());
            QueryLogic.Expressions.Register((FunnelEntryEntity e) => e.CustomerContacts());
            QueryLogic.Expressions.Register((FunnelEntryEntity e) => e.SupplierContacts());

            sb.Include<PortfolioDirectingGroupEntity>()
                  .WithSave(PortfolioDirectingGroupOperation.Save)
                  .WithUniqueIndexMList(e => e.Members, m => m.Element.IsChair)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id
                  });

            ProjectInitiationRequestLogic.Start(sb);
        }
    }


    public class FunnelEntryGraph : Graph<FunnelEntryEntity>
    {
        public static void Register()
        {
            new Execute(FunnelEntryOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Execute(FunnelEntryOperation.MoveToProject)
            {
                CanExecute = e => e.Status == FunnelStatus.Offer || e.Status == FunnelStatus.Approved ? null : FunnelMessage.IsNotAllowedOnStatus0.NiceToString(e.Status.NiceToString()),
                Execute = (e, _) => 
                {
                    var project = new ProjectEntity
                    {
                        Name = e.Name,
                        ProjectManager = UserEntity.Current,
                    };
                    project.Mixin<ProjectTaskMixin>().ProjectPrefix = "TFS";
                    project.Mixin<ProjectTaskMixin>().WorkLogCommentMandatory = true;

                    project.Execute(ProjectOperation.Save);

                    new ProjectMemberEntity
                    {
                        Project = project.ToLite(),
                        User = UserEntity.Current,
                        ProjectAccess = ProjectAccessType.Admin,
                        ProtocolAccess = ProtocolAccess.Write,
                    }.Execute(ProjectMemberOperation.Save);

                    var billingScript = new BillingScriptEntity
                    {
                        Project = project.ToLite(),
                    };

                    var column = new ColumnEntity
                    {
                        Name = "To Do",
                        Project = project.ToLite(),
                    }.Execute(ColumnOperation.Save);

                    var column2 = new ColumnEntity
                    {
                        Name = "Done",
                        Project = project.ToLite(),
                        ArchiveTasksOlderThan = 10,
                    }.Execute(ColumnOperation.Save);

                    new BoardEntity
                    {
                        Name = "Board",
                        Project = project.ToLite(),
                        Columns = new List<Lite<ColumnEntity>> { column.ToLite(), column2.ToLite() }.ToMList(),
                    }.Execute(BoardOperation.Save);

                    Database.Query<MeetingProtocolEntity>().Where(mp => mp.Project.Is(e)).UnsafeUpdate(mp => mp.Project, mp => project.ToLite());
                    Database.Query<ProtocolPointEntity>().Where(pp => pp.Project.Is(e)).UnsafeUpdate(pp => pp.Project, pp => project.ToLite());
                    Database.Query<ExternalProjectMemberEntity>().Where(epm => epm.Project.Is(e)).UnsafeUpdate(epm => epm.Project, epm => project.ToLite());
                    Database.Query<StakeholderEntity>().Where(s => s.Project.Is(e)).UnsafeUpdate(s => s.Project, s => project.ToLite());

                    Database.MListQuery((PortfolioEntity p) => p.Projects).Where(p => p.Element.Project.Is(e)).UnsafeUpdateMList(mle => mle.Element.Project, mle => project.ToLite());
                    e.Delete();
                },
            }.Register();

            new Delete(FunnelEntryOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
