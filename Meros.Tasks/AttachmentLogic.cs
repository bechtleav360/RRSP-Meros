using Meros.Project;
using Signum.Alerts;
using Signum.Files;

namespace Meros.Tasks;

public static class AttachmentLogic
{
    [AutoExpressionField]
    public static IQueryable<AttachmentEntity> Attachments(this TaskEntity c) => As.Expression(() => Database.Query<AttachmentEntity>().Where(a => a.Task.Is(c)));

    [AutoExpressionField]
    public static IQueryable<AttachmentEntity> Attachments(this CommentEntity c) => As.Expression(() => Database.Query<AttachmentEntity>().Where(a => a.Comment.Is(c)));

    [AutoExpressionField]
    public static AttachmentInfo ToAttachmentInfo(this AttachmentEntity a) => As.Expression(() => new AttachmentInfo
    {
        Entity = a.ToLite(),
        User = a.User,
        CreationDate = a.CreationDate,
        File = a.File,
        Type = a.Type
    });

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm attachmentsFolder)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<AttachmentEntity>()
          .WithUniqueIndex(a => new { a.TfsLegacyId, a.Task})
          .WithUniqueIndex(a => new { a.JiraLegacyId })
          .WithExpressionFrom((TaskEntity c) => c.Attachments())
          .WithQuery(() => a => new
          {
              Entity = a,
              a.Id,
              a.Type,
              a.File,
              a.Task,
          });

        AttachmentGraph.Register();
        AlertLogic.RegisterAlertType(AttachmentAlert.AttachmentCreated, AttachmentAlertMessage.NewAttachmentTargetCreatedIn0);
        AlertLogic.RegisterAlertType(AttachmentAlert.AttachmentDeleted, AttachmentAlertMessage.AttachmentTarget0DeletedIn1);

        FileTypeLogic.Register(AttachmentFileType.Attachment, attachmentsFolder);

        Schema.Current.EntityEvents<TaskEntity>().PreUnsafeDelete += query => { query.SelectMany(q => q.Attachments()).UnsafeDelete(); return null; };
        Schema.Current.EntityEvents<CommentEntity>().PreUnsafeDelete += query => { query.SelectMany(q => q.Attachments()).UnsafeDelete(); return null; };

        DomainRoleLogic.RegisterDomain<AttachmentEntity>(a => a.Task.Entity.Domain, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks);
        
    }

    public class AttachmentGraph : Graph<AttachmentEntity>
    {
        public static void Register()
        {
            new Execute(AttachmentOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (a, _) =>
                {
                    if (a.IsNew)
                    {
                        a.Task.EnsureNotificationConfig();
                        foreach (var u in a.Task.UsersToNotify())
                        {
                            a.CreateAlert(AttachmentAlert.AttachmentCreated, textArguments: new[] { a.Task.ToString() }, recipient: u, linkTarget: a.Task, groupTarget: a.Task.InDB(t => (Lite<Entity>)t.Domain));
                        }
                    }
                },
            }.Register();

            new Delete(AttachmentOperation.Delete)
            {
                Delete = (a, _) => 
                {
                    a.Task.EnsureNotificationConfig();
                    foreach (var u in a.Task.UsersToNotify())
                    {
                        a.CreateAlert(AttachmentAlert.AttachmentDeleted, textArguments: new[] { a.ToString(), a.Task.ToString() }, recipient: u, linkTarget: a.Task, groupTarget: a.Task.InDB(t => (Lite<Entity>)t.Domain));
                    }

                    a.Delete();
                },
            }.Register();
        }
    }
}
