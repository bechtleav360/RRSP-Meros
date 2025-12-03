using DocumentFormat.OpenXml;
using Meros.Project;
using Signum.Files;
using Signum.Word;

namespace Meros.PlanningProject.PSC;

public static class ChangeRequestLogic
{
    static Func<Lite<WordTemplateEntity>?> getChangeRequestReportTemplate = null!;
    public static Lite<WordTemplateEntity>? ChangeRequestReportTemplate
    {
        get { return getChangeRequestReportTemplate(); }
    }

    [AutoExpressionField]
    public static ChangeRequestTemplateEntity? ReportTemplate(this ChangeRequestEntity e) =>
    As.Expression(() => Database.Query<ChangeRequestTemplateEntity>()
        .Where(pt => pt.Project.Is(e.Domain))
        .FirstOrDefault());

    public static void Start(SchemaBuilder sb, 
        IFileTypeAlgorithm changeRequestReportFileFolder,
        IFileTypeAlgorithm changeRequestAttachmentFileFolder, 
        Func<Lite<WordTemplateEntity>?> getChangeRequestReportTemplateConfig)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        getChangeRequestReportTemplate = getChangeRequestReportTemplateConfig;

        sb.Include<ChangeRequestEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.UniqID,
                e.RequestDate,
                e.Status,
                e.Title,
                e.ExactCost,
                e.Domain,
            });
        ChangeRequestGraph.Register();

        sb.Include<ChangeRequestTemplateEntity>()
            .WithSave(ChangeRequestTemplateOperation.Save)
            .WithDelete(ChangeRequestTemplateOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Project,
                e.Template
            });

        QueryLogic.Expressions.Register((ChangeRequestEntity e) => e.ReportTemplate());

        FileTypeLogic.Register(ChangeRequestFileType.ReportFile, changeRequestReportFileFolder);
        FileTypeLogic.Register(ChangeRequestFileType.Attachment, changeRequestAttachmentFileFolder);

        sb.Include<ChangeRequestCommentEntity>()
              .WithSave(ChangeRequestCommentOperation.Save)
              .WithDelete(ChangeRequestCommentOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.User,
                  e.Date,
                  e.Comment,
                  e.ChangeRequest,
              });

        DomainRoleLogic.RegisterDomain<ChangeRequestEntity>(pcr => pcr.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ChangeRequestCommentEntity>(pcrc => pcrc.ChangeRequest.Entity.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ChangeRequestTemplateEntity>(pcrt => pcrt.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
    }

    public class ChangeRequestGraph : Graph<ChangeRequestEntity>
    {
        public static void Register()
        {
            new Construct(ChangeRequestOperation.Create)
            {
                Construct = (_) => new ChangeRequestEntity
                {
                    RequestDate = Clock.Now.ToDateOnly(),
                    Status = ChangeRequestStatus.Draft,
                    ExactCost = 0,
                    Priority = ChangeRequestPriority.Low,
                }
            }.Register();

            new Execute(ChangeRequestOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.HandleSave();
                },
            }.Register();

            new Execute(ChangeRequestOperation.CreateSibling)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<ChangeRequestEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(ChangeRequestOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
                },
            }.Register();

            new Execute(ChangeRequestOperation.Generate)
            {
                Execute = (e, _) =>
                {
                    var tempate = e.ReportTemplate()?.Template ?? ChangeRequestReportTemplate ?? throw new InvalidOperationException(ChangeRequestMessage.ChangeRequestTemplateNotFound.NiceToString());

                    var file = tempate.CreateReportFileContent(e, model: new ChangeRequestWordModel(e));
                    e.GeneratedFile = new FilePathEmbedded(ChangeRequestFileType.ReportFile, file.FileName, file.Bytes);
                    e.Save();

                    PSCServer.AddSingleId(e);
                },
            }.Register();

            new Delete(ChangeRequestOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();
                },
            }.Register();
        }
    }
}

public class ChangeRequestWordModel : WordModel<ChangeRequestEntity>
{
    public ChangeRequestWordModel(ChangeRequestEntity e) : base(e)
    {
    }

    public static IEnumerable<OpenXmlElement> HtmlToWord(string html, WordTemplateParameters p)
    {
        return HtmlToWordConverter.HtmlToWord(html, p);
    }
}
