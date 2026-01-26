using DocumentFormat.OpenXml;
using Markdig;
using Meros.PlanningProject.Base;
using Meros.PlanningProject.PSC;
using Meros.Project;
using Meros.Project.Orders;
using Signum.Files;
using Signum.Word;


namespace Meros.PlanningProject.BusinessCase;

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
        .Where(pt => pt.Project.Is(e.Domain))
        .FirstOrDefault());

    [AutoExpressionField]
    public static decimal ExpectedTotalCost(this BusinessCaseEntity entity) => As.Expression(() =>
        Database.Query<OrderPositionEntity>().Where(op => op.Order.Entity.Domains.Contains(entity.Domain) && op.TotalPrice.HasValue).Sum(op => op.TotalPrice!.Value)
    );

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm businessCaseBaseLineFileFolder, Func<Lite<WordTemplateEntity>?> getDefaultReportTemplateConfig)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        getDefaultReportTemplate = getDefaultReportTemplateConfig;

        sb.Include<BusinessCaseEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Domain,
                e.ClientSummary
            });

        BusinessCaseGraph.Register();
        FileTypeLogic.Register(BusinessCaseFileType.BaseLine, businessCaseBaseLineFileFolder);

        sb.Schema.WhenIncluded<OrderPositionEntity>(() =>
        {
            QueryLogic.Expressions.Register((BusinessCaseEntity bc) => bc.ExpectedTotalCost());
        });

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


        DomainRoleLogic.RegisterModuleName(typeof(BusinessCaseLogic), () => typeof(BusinessCaseEntity).NiceName());
        DomainRoleLogic.RegisterDomain<BusinessCaseEntity>(bc => bc.Domain);
        DomainRoleLogic.RegisterDomain<ProjectBusinessCaseTemplateEntity>(bct => bct.Project, copyAccessFromType: typeof(BusinessCaseEntity));
        DomainRoleLogic.RegisterDomain<ProjectCharterTemplateEntity>(ct => ct.Source, copyAccessFromType: typeof(CharterEntity));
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

        new Execute(BusinessCaseOperation.CreateBaseline)
        {
            Execute = (e, args) => 
            {
                var title = args.TryGetArgC<string>();
                var tempate = e.ReportTemplate()?.Template ?? BusinessCaseLogic.DefaultReportTemplate ?? throw new InvalidOperationException(BusinessCaseMessage.BusinessCaseTemplateNotFound.NiceToString());

                var file = tempate.CreateReportFileContent(e, model: new BusinessCaseWordModel(e));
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

public class BusinessCaseWordModel : WordModel<BusinessCaseEntity>
{
 
    public BusinessCaseWordModel(BusinessCaseEntity e) : base(e)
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
