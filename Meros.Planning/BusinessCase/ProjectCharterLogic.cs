using DocumentFormat.OpenXml;
using Meros.Planning.WorkPackage;
using Meros.Project;
using Signum.Files;
using Signum.Word;
using Markdig;
using Meros.Project.Orders;
using Meros.Planning.PSC;
using Meros.Protocol;
using Meros.Risk;
using Meros.Stakeholder;
using Meros.Roadmap;

namespace Meros.Planning.BusinessCase;

public static class ProjectCharterLogic
{
    static Func<Lite<WordTemplateEntity>?> getDefaultReportTemplate = null!;
    public static Lite<WordTemplateEntity>? DefaultReportTemplate
    {
        get { return getDefaultReportTemplate(); }
    }

    [AutoExpressionField]
    public static ProjectProjectCharterTemplateEntity? ReportTemplate(this ProjectCharterEntity e) =>
    As.Expression(() => Database.Query<ProjectProjectCharterTemplateEntity>()
        .Where(pt => pt.Project.Is(e.Project))
        .FirstOrDefault());

    [AutoExpressionField]
    public static decimal ExpectedTotalCost(this ProjectCharterEntity entity) => As.Expression(() => 
        Database.Query<OrderPositionEntity>().Where(op => op.Order.Entity.Projects.Contains(entity.Project) && op.TotalPrice.HasValue).Sum(op => op.TotalPrice!.Value)
    );

    [AutoExpressionField]
    public static IQueryable<ProjectCharterTextBlockEntity> TextBlocks(this ProjectCharterEntity e) =>
        As.Expression(() => Database.Query<ProjectCharterTextBlockEntity>().Where(a => a.Owner.Is(e)));

    public static void Start(SchemaBuilder sb, Func<Lite<WordTemplateEntity>?> getDefaultReportTemplateConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            getDefaultReportTemplate = getDefaultReportTemplateConfig;

            sb.Include<ProjectCharterEntity>()
                .WithExpressionTo(e => e.TextBlocks())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Project,
                    e.ProjectSummary
                });

            ProjectCharterGraph.Register();

            QueryLogic.Expressions.Register((ProjectCharterEntity bc) => bc.ExpectedTotalCost());

            sb.Include<ProjectProjectCharterTemplateEntity>()
                  .WithSave(ProjectProjectCharterTemplateOperation.Save)
                  .WithDelete(ProjectProjectCharterTemplateOperation.Delete)
                  .WithUniqueIndex(e => new { e.Project, e.Template })
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Project,
                      e.Template
                  });

            sb.Include<ProjectCharterTextBlockEntity>()
                .WithSave(ProjectCharterTextBlockOperation.Save)
                .WithDelete(ProjectCharterTextBlockOperation.Delete)
                .WithUniqueIndex(pt => new { pt.Name, pt.Property }, pt => pt.Owner == null)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Owner,
                    e.Property,
                    e.Text
                });
        }
    }
}

public class ProjectCharterGraph : Graph<ProjectCharterEntity>
{
    public static void Register()
    {
        new Execute(ProjectCharterOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => 
            {
                ProjectCharterTextBlockEntity?[] current = [e.Method, e.Summary, e.ChangeManagement, e.ConfigurationManagement, e.BusinessImplementation, e.RoleDescription];
                e.Save();
                var error = current.NotNull().Where(tb => tb.Owner != null && !tb.Owner.Is(e)).ToList();
                
                if (error.Any())
                    throw new InvalidOperationException($"The Owner of Text Block is not this project charter.\n {error.ToString("\n")}");

                e.TextBlocks().Where(tb => !current.NotNull().Contains(tb)).UnsafeDelete();
            },
        }.Register();

        new Execute(ProjectCharterOperation.CreateBaseline)
        {
            Execute = (e, args) => 
            {
                var title = args.TryGetArgC<string>();
                var tempate = e.ReportTemplate()?.Template ?? ProjectCharterLogic.DefaultReportTemplate ?? throw new InvalidOperationException(ProjectCharterMessage.ProjectCharterTemplateNotFound.NiceToString());

                var file = tempate.CreateReportFileContent(e, model: new ProjectCharterWordModel(e));
                e.Baselines.Add(new BusinessCaseBaselineEmbedded
                { 
                    BaseLine = new FilePathEmbedded(BusinessCaseFileType.BaseLine, file.FileName, file.Bytes), 
                    Version = e.Baselines.Count, 
                    Title = title 
                });
                e.Save();
            },
        }.Register();
    }
}

public class ProjectCharterWordModel : WordModel<ProjectCharterEntity>
{
    List<ProjectGoalEntity> SuccessCriteriaGoals;
    List<ProjectGoalEntity> ExpectedBenefits;
    List<ProjectGoalEntity> NonFinancialBenefits;
    List<ProjectGoalEntity> MeasurableCriteria;
    List<MilestoneEntity> Milestons;
    List<ProjectRiskEntity> Risks;
    List<StakeholderEntity> Stakeholders;
    List<EventEntity> ReviewDates;
 
    public ProjectCharterWordModel(ProjectCharterEntity e) : base(e)
    {
        SuccessCriteriaGoals = Database.RetrieveList(e.SuccessCriteriaGoals);
        Milestons = Database.RetrieveList(e.Milestons);
        Risks = Database.RetrieveList(e.Risks);
        ReviewDates = Database.RetrieveList(e.ReviewDates);
    }

    public static IEnumerable<OpenXmlElement> HtmlToWord(string html, WordTemplateParameters p)
    {
        return HtmlToWordConverter.HtmlToWord(html, p);
    }

    public static IEnumerable<OpenXmlElement> MarkdownToWord(string md, WordTemplateParameters p)
    {
        return HtmlToWordConverter.HtmlToWord(Markdown.ToHtml(md ?? ""), p);
    }
}
