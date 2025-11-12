using DocumentFormat.OpenXml;
using Markdig;
using Meros.PlanningProject.PSC;
using Meros.Project;
using Meros.Project.Orders;
using Signum.Files;
using Signum.Word;

namespace Meros.PlanningProject.BusinessCase;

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
        .Where(pt => pt.Source.Is(e.Domain))
        .FirstOrDefault());

    [AutoExpressionField]
    public static decimal ExpectedTotalCost(this CharterEntity entity) => As.Expression(() => 
        Database.Query<OrderPositionEntity>().Where(op => op.Order.Entity.Projects.Contains(entity.Domain) && op.TotalPrice.HasValue).Sum(op => op.TotalPrice!.Value)
    );

    [AutoExpressionField]
    public static IQueryable<CharterTextBlockEntity> TextBlocks(this CharterEntity e) =>
        As.Expression(() => Database.Query<CharterTextBlockEntity>().Where(a => a.Charter.Is(e)));

    public static void Start(SchemaBuilder sb, Func<Lite<WordTemplateEntity>?> getDefaultReportTemplateConfig)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        getDefaultReportTemplate = getDefaultReportTemplateConfig;

        sb.Include<CharterEntity>()
            .WithExpressionTo(e => e.TextBlocks())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Domain,
                e.ProjectSummary
            });

        ProjectCharterGraph.Register();

        sb.Schema.WhenIncluded<OrderPositionEntity>(() =>
        {
            QueryLogic.Expressions.Register((CharterEntity bc) => bc.ExpectedTotalCost());
        });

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
            .WithUniqueIndex(pt => new { pt.Name, pt.Property }, pt => pt.Charter == null)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.Charter,
                e.Property,
                e.Text
            });
    }

    public static void RegisterTypeConditions()
    {
        DomainRoleLogic.RegisterDomain<CharterEntity>(c => c.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<CharterTextBlockEntity>(c => c.Charter!.Entity.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);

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
                var error = current.NotNull().Where(tb => tb.Charter != null && !tb.Charter.Is(e)).ToList();
                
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
