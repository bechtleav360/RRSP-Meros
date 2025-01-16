using DocumentFormat.OpenXml;
using Meros.Project;
using Meros.Protocol;
using Microsoft.SqlServer.Types;
using Signum.API;
using Signum.Authorization;
using Signum.Files;
using Signum.Word;

namespace Meros.Planning.PSC;

public static class ChangeRequestLogic
{
    static Func<Lite<WordTemplateEntity>?> getChangeRequestReportTemplate = null!;
    public static Lite<WordTemplateEntity>? ChangeRequestReportTemplate
    {
        get { return getChangeRequestReportTemplate(); }
    }

    [AutoExpressionField]
    public static ProjectChangeRequestTemplateEntity? ReportTemplate(this ProjectChangeRequestEntity e) =>
    As.Expression(() => Database.Query<ProjectChangeRequestTemplateEntity>()
        .Where(pt => pt.Project.Is(e.Project))
        .FirstOrDefault());

    public static void Start(SchemaBuilder sb, 
        IFileTypeAlgorithm changeRequestReportFileFolder,
        IFileTypeAlgorithm changeRequestAttachmentFileFolder, 
        Func<Lite<WordTemplateEntity>?> getChangeRequestReportTemplateConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            getChangeRequestReportTemplate = getChangeRequestReportTemplateConfig;

            sb.Include<ProjectChangeRequestEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.RequestDate,
                    e.Status,
                    e.Title,
                    e.ExactCost,
                    e.Project,
                });
            ProjectChangeRequestGraph.Register();

            sb.Include<ProjectChangeRequestTemplateEntity>()
                .WithSave(ProjectChangeRequestTemplateOperation.Save)
                .WithDelete(ProjectChangeRequestTemplateOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Project,
                    e.Template
                });

            QueryLogic.Expressions.Register((ProjectChangeRequestEntity e) => e.ReportTemplate());

            FileTypeLogic.Register(ChangeRequestFileType.ReportFile, changeRequestReportFileFolder);
            FileTypeLogic.Register(ChangeRequestFileType.Attachment, changeRequestAttachmentFileFolder);

            sb.Include<ProjectChangeRequestCommentEntity>()
                  .WithSave(ProjectChangeRequestCommentOperation.Save)
                  .WithDelete(ProjectChangeRequestCommentOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.User,
                      e.Date,
                      e.Comment,
                      e.ChangeRequest,
                  });
        }
    }

    public class ProjectChangeRequestGraph : Graph<ProjectChangeRequestEntity>
    {
        public static void Register()
        {
            new Construct(ProjectChangeRequestOperation.Create)
            {
                Construct = (_) => new ProjectChangeRequestEntity
                {
                    RequestDate = Clock.Now.ToDateOnly(),
                    Status = ChangeRequestStatus.Draft,
                    ExactCost = 0,
                    Priority = ChangeRequestPriority.Low,
                }
            }.Register();

            new Execute(ProjectChangeRequestOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.HandleSave();
                },
            }.Register();

            new Execute(ProjectChangeRequestOperation.CreateSibling)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<ProjectChangeRequestEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(ProjectChangeRequestOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
                },
            }.Register();

            new Execute(ProjectChangeRequestOperation.Generate)
            {
                Execute = (e, _) =>
                {
                    var tempate = e.ReportTemplate()?.Template ?? ChangeRequestReportTemplate ?? throw new InvalidOperationException(ChangeRequestMessage.ChangeRequestTemplateNotFound.NiceToString());

                    var file = tempate.CreateReportFileContent(e, model: new ChangeRequestWordModel(e));
                    e.GeneratedFile = new FilePathEmbedded(ChangeRequestFileType.ReportFile, file.FileName, file.Bytes);
                    e.Save();

                    var pd = (Dictionary<string, List<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, List<string>>());
                    var hubKey = $"{TypeLogic.GetCleanName(e.GetType())}{e.Project?.Id}";
                    List<string> parentIds = [e.Parent?.Id.ToString() ?? "Null"];
                    pd.Add(hubKey, parentIds);
                },
            }.Register();

            new Delete(ProjectChangeRequestOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();
                },
            }.Register();
        }
    }
}

public class ChangeRequestWordModel : WordModel<ProjectChangeRequestEntity>
{
    public ChangeRequestWordModel(ProjectChangeRequestEntity e) : base(e)
    {
    }

    public static IEnumerable<OpenXmlElement> HtmlToWord(string html, WordTemplateParameters p)
    {
        return HtmlToWordConverter.HtmlToWord(html, p);
    }
}
