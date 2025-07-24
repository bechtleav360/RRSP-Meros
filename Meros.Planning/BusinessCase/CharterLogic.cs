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

public static class CharterLogic
{
    static Func<Lite<WordTemplateEntity>?> getDefaultReportTemplate = null!;
    public static Lite<WordTemplateEntity>? DefaultReportTemplate
    {
        get { return getDefaultReportTemplate(); }
    }

    [AutoExpressionField]
    public static ProjectCharterTemplateEntity? ReportTemplate(this CharterEntity e) =>
    As.Expression(() => Database.Query<ProjectCharterTemplateEntity>()
        .Where(pt => pt.Source.Is(e.Owner))
        .FirstOrDefault());

    [AutoExpressionField]
    public static decimal ExpectedTotalCost(this CharterEntity entity) => As.Expression(() => 
        Database.Query<OrderPositionEntity>().Where(op => op.Order.Entity.Projects.Contains(entity.Owner) && op.TotalPrice.HasValue).Sum(op => op.TotalPrice!.Value)
    );

    [AutoExpressionField]
    public static IQueryable<CharterTextBlockEntity> TextBlocks(this CharterEntity e) =>
        As.Expression(() => Database.Query<CharterTextBlockEntity>().Where(a => a.Owner.Is(e)));

    public static void Start(SchemaBuilder sb, Func<Lite<WordTemplateEntity>?> getDefaultReportTemplateConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            getDefaultReportTemplate = getDefaultReportTemplateConfig;

            sb.Include<CharterEntity>()
                .WithExpressionTo(e => e.TextBlocks())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Owner,
                    e.ProjectSummary
                });

            ProjectCharterGraph.Register();

            QueryLogic.Expressions.Register((CharterEntity bc) => bc.ExpectedTotalCost());

            sb.Include<ProjectCharterTemplateEntity>()
                  .WithSave(ProjectCharterTemplateOperation.Save)
                  .WithDelete(ProjectCharterTemplateOperation.Delete)
                  .WithUniqueIndex(e => new { e.Source, e.Template })
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Source,
                      e.Template
                  });

            sb.Include<CharterTextBlockEntity>()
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

public class ProjectCharterGraph : Graph<CharterEntity>
{
    public static void Register()
    {
        new Execute(CharterOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => 
            {
                CharterTextBlockEntity?[] current = [e.Method, e.Summary, e.ChangeManagement, e.ConfigurationManagement, e.RoleDescription];
                e.Save();
                var error = current.NotNull().Where(tb => tb.Owner != null && !tb.Owner.Is(e)).ToList();
                
                if (error.Any())
                    throw new InvalidOperationException($"The Owner of Text Block is not this project charter.\n {error.ToString("\n")}");

                e.TextBlocks().Where(tb => !current.NotNull().Contains(tb)).UnsafeDelete();
            },
        }.Register();

        new Execute(CharterOperation.CreateBaseline)
        {
            Execute = (e, args) => 
            {
                var title = args.TryGetArgC<string>();
                var tempate = e.ReportTemplate()?.Template ?? CharterLogic.DefaultReportTemplate ?? throw new InvalidOperationException(ProjectCharterMessage.CharterTemplateNotFound.NiceToString());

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

public class ProjectCharterWordModel : WordModel<CharterEntity>
{
    public ProjectCharterWordModel(CharterEntity e) : base(e)
    {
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
