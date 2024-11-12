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

public static class BusinessCaseLogic
{
    static Func<Lite<WordTemplateEntity>?> getDefaultReportTemplate = null!;
    public static Lite<WordTemplateEntity>? DefaultReportTemplate
    {
        get { return getDefaultReportTemplate(); }
    }

    [AutoExpressionField]
    public static ProjectBusinessCaseTemplateEntity? ReportTemplate(this BusinessCaseEntity e) =>
    As.Expression(() => Database.Query<ProjectBusinessCaseTemplateEntity>()
        .Where(pt => pt.Project.Is(e.Project))
        .FirstOrDefault());

    [AutoExpressionField]
    public static decimal ExpectedTotalCost(this BusinessCaseEntity entity) => As.Expression(() => 
        Database.Query<OrderPositionEntity>().Where(op => op.Projects.Any(p => p.Is(entity.Project)) && op.TotalPrice.HasValue).Sum(op => op.TotalPrice!.Value)
    );

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm businessCaseBaseLineFileFolder, Func<Lite<WordTemplateEntity>?> getDefaultReportTemplateConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            getDefaultReportTemplate = getDefaultReportTemplateConfig;

            sb.Include<BusinessCaseEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Project,
                    e.ProjectSummary
                });

            BusinessCaseGraph.Register();
            FileTypeLogic.Register(BusinessCaseFileType.BaseLine, businessCaseBaseLineFileFolder);

            QueryLogic.Expressions.Register((BusinessCaseEntity bc) => bc.ExpectedTotalCost());

            sb.Include<ProjectBusinessCaseTemplateEntity>()
                  .WithSave(ProjectBusinessCaseTemplateOperation.Save)
                  .WithDelete(ProjectBusinessCaseTemplateOperation.Delete)
                  .WithUniqueIndex(e => new { e.Project, e.Template })
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Project,
                      e.Template
                  });
        }
    }
}


public class BusinessCaseGraph : Graph<BusinessCaseEntity>
{
    public static void Register()
    {
        new Execute(BusinessCaseOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => { },
        }.Register();

        new Execute(BusinessCaseOperation.CreateBaseLine)
        {
            Execute = (e, args) => 
            {
                var title = args.TryGetArgC<string>();
                var tempate = e.ReportTemplate()?.Template ?? BusinessCaseLogic.DefaultReportTemplate ?? throw new InvalidOperationException(BusinessCaseMessage.BusinessCaseTemplateNotFound.NiceToString());

                var file = tempate.CreateReportFileContent(e, model: new BusinessCaseWordModel(e));
                e.BaseLines.Add(new BusinessCaseBaseLineEmbedded 
                { 
                    BaseLine = new FilePathEmbedded(BusinessCaseFileType.BaseLine, file.FileName, file.Bytes), 
                    Version = e.BaseLines.Count, 
                    Title = title 
                });
                e.Save();
            },
        }.Register();
    }
}

public class BusinessCaseWordModel : WordModel<BusinessCaseEntity>
{
    List<ProjectGoalEntity> ProjectGoals;
    List<ProjectGoalEntity> ExpectedBenefits;
    List<ProjectGoalEntity> NonFinancialBenefits;
    List<ProjectGoalEntity> MeasurableCriteria;
    List<MilestoneEntity> Milestons;
    List<ProjectRiskEntity> Risks;
    List<StakeholderEntity> Stakeholders;
    List<EventEntity> ReviewDates;
 
    public BusinessCaseWordModel(BusinessCaseEntity e) : base(e)
    {
        ProjectGoals = e.ProjectGoals.Select(pg => pg.Retrieve()).ToList();
        ExpectedBenefits = e.ExpectedBenefits.Select(pg => pg.Retrieve()).ToList();
        NonFinancialBenefits = e.NonFinancialBenefits.Select(pg => pg.Retrieve()).ToList();
        MeasurableCriteria = e.MeasurableCriteria.Select(pg => pg.Retrieve()).ToList();
        Milestons = e.Milestons.Select(pg => pg.Retrieve()).ToList();
        Risks = e.Risks.Select(pg => pg.Retrieve()).ToList();
        ReviewDates = e.ReviewDates.Select(pg => pg.Retrieve()).ToList();
        Stakeholders = e.Stakeholders.Select(pg => pg.Retrieve()).ToList();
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
