using Meros.Project;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Files;
using System.Text.RegularExpressions;

namespace Meros.Tasks;

public static class CommentLogic
{
    [AutoExpressionField]
    public static IQueryable<CommentEntity> Comments(this TaskEntity c) =>
        As.Expression(() => Database.Query<CommentEntity>().Where(c2 => c2.Task.Is(c)));

    [AutoExpressionField]
    public static CommentInfo ToCommentInfo(this CommentEntity c) => As.Expression(() => new CommentInfo
    {
        Entity = c.ToLite(),
        Text = c.Text,
        CreationDate = c.CreationDate,
        User = c.User,
    });

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<CommentEntity>()
          .WithUniqueIndex(a => new { a.LegacyId, a.Task })
          .WithExpressionFrom((TaskEntity c) => c.Comments())
          .WithQuery(() => c => new
          {
              Entity = c,
              c.Id,
              c.Task,
              c.Text,
          });

        AlertLogic.RegisterAlertType(CommentAlert.CommentCreated, CommentAlertMessage.NewCommentTargetCreatedIn0);
        AlertLogic.RegisterAlertType(CommentAlert.CommentModified, CommentAlertMessage.CommentTargetModifiedIn0);
        AlertLogic.RegisterAlertType(CommentAlert.CommentDeleted, CommentAlertMessage.CommentTarget0DeletedIn1);

        CommentGraph.Register();

        Schema.Current.EntityEvents<TaskEntity>().PreUnsafeDelete += query =>
        {
            query.SelectMany(q => q.Comments()).UnsafeDelete();
            return null;
        };

        DomainRoleLogic.RegisterDomain<CommentEntity>(c => c.Task.Entity.Domain);
    }

    public class CommentGraph : Graph<CommentEntity>
    {
        public static void Register()
        {
            new Execute(CommentOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                CanExecute = com => com.IsNew || com.User.Is(UserEntity.Current) ? null : TaskMessage.ThisCommentIsNotCreatedByYou.NiceToString(),
                Execute = (com, _) =>
                {
                    var isNew = com.IsNew;
                    var isModified = GraphExplorer.IsGraphModified(com);
                    InlineImagesLogic.SynchronizeInlineImages(com);

                    if (isNew)
                    {
                        com.Task.EnsureNotificationConfig();
                        foreach (var u in com.Task.UsersToNotify())
                        {
                            com.CreateAlert(CommentAlert.CommentCreated, textArguments: new[] { com.Task.ToString() }, recipient: u, linkTarget: com.Task, groupTarget: com.Task.InDB(t => (Lite<Entity>)t.Domain));
                        }
                    }
                    else if(isModified)
                    {
                        com.Task.EnsureNotificationConfig();
                        foreach (var u in com.Task.UsersToNotify())
                        {
                            com.Alerts().Where(a => a.AlertType.Is(CommentAlert.CommentModified) && a.Recipient.Is(com.User) && a.State == AlertState.Saved).UnsafeDelete();

                            com.CreateAlert(CommentAlert.CommentModified, textArguments: new[] { com.Task.ToString() }, recipient: u, linkTarget: com.Task, groupTarget: com.Task.InDB(t => (Lite<Entity>)t.Domain));
                        }
                    }
                },
            }.Register();

            new Delete(CommentOperation.Delete)
            {
                Delete = (com, _) => 
                {
                    com.Task.EnsureNotificationConfig();
                    foreach (var u in com.Task.UsersToNotify())
                    {
                        com.CreateAlert(CommentAlert.CommentDeleted, textArguments: new[] { com.ToString(), com.Task.ToString() }, recipient: u, linkTarget: com.Task, groupTarget: com.Task.InDB(t => (Lite<Entity>)t.Domain));
                    }

                    com.Delete();
                },
            }.Register();
        }
    }
}
#pragma warning disable CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.

public abstract class HistoryInfo
{
    public Lite<Entity> Entity;
    public Lite<UserEntity> User;
    public DateTime CreationDate;
    public abstract NotificationType NotificationType { get; }
}

public class CommentInfo : HistoryInfo
{
    public string Text;
    public override NotificationType NotificationType => NotificationType.Commented;
}

public class AttachmentInfo : HistoryInfo
{
    public FilePathEmbedded File;
    public AttachmentType Type;

    public override NotificationType NotificationType => NotificationType.Attached;
}

public class TaskTransitionInfo : HistoryInfo
{
    public Lite<ColumnEntity>? From;
    public Lite<ColumnEntity>? To;

    public int? ToPosition;
    public int? FromPosition;
    public NotificationType type;
    public override NotificationType NotificationType => type;
}
#pragma warning restore CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.

public static class InlineImagesLogic
{
    public static Regex ImgRegex = new Regex(@"<img(\s+(?<key>[\w\-]+)\s*=\s*""(?<value>[^""]+)"")+\s*/?>");

    public static bool SynchronizeInlineImages(ITextWithImagesEntity entity)
    {
        using (OperationLogic.AllowSave<AttachmentEntity>())
        {
            var toDeleteAttachments = entity.IsNew ? new Dictionary<PrimaryKey, Lite<AttachmentEntity>>() :
            entity is CommentEntity com ? com.Attachments().Where(a => a.Type == AttachmentType.InlineImage).Select(a => a.ToLite()).ToDictionaryEx(a => a.Id) :
            entity is TaskEntity ta ? ta.Attachments().Where(a => a.Comment == null && a.Type == AttachmentType.InlineImage).Select(a => a.ToLite()).ToDictionaryEx(a => a.Id) :
            throw new UnexpectedValueException(entity);

            List<AttachmentEntity> newAttachments = new List<AttachmentEntity>();

            var newText = ImgRegex.Replace(entity.TextWithImages ?? "", m =>
            {
                Dictionary<string, string> atts = GetTagAttributes(m);

                var newAtts = atts.ToDictionary();
                if (atts.TryGetValue("data-attachment-id", out var attachmentId))
                {
                    toDeleteAttachments.Remove(new PrimaryKey(int.Parse(attachmentId)));
                }

                if (atts.TryGetValue("data-binary-file", out var base64Data))
                {
                    var bytes = Convert.FromBase64String(base64Data);
                    var file = new FilePathEmbedded(AttachmentFileType.Attachment, atts.TryGetC("data-file-name") ?? "image.png", bytes);
                    var attachment = new AttachmentEntity
                    {
                        File = file,
                        Task = entity is CommentEntity c ? c.Task :
                        entity is TaskEntity t ? t.ToLite(t.IsNew) :
                        throw new UnexpectedValueException(entity),
                        Type = AttachmentType.InlineImage,
                        User = UserEntity.Current,
                        Comment = entity is CommentEntity c2 ? c2.ToLite(c2.IsNew) : null
                    };

                    newAtts.Remove("data-binary-file");

                    if (attachment.Task.IsNew || attachment.Comment != null && attachment.Comment.IsNew)
                    {
                        newAtts.Add("data-hash", file.Hash!);
                        newAttachments.Add(attachment);
                    }
                    else
                    {
                        attachment.Save();
                        newAtts.Add("data-attachment-id", attachment.Id.ToString());
                    }
                }

                return $"<img {newAtts.ToString(a => @$"{a.Key}=""{a.Value}""", " ")}/>";
            });

            if (toDeleteAttachments.Any())
                Database.DeleteList(toDeleteAttachments.Values.ToList());

            if (entity.TextWithImages == newText)
                return false;

            entity.TextWithImages = newText;

            if (newAttachments.Any())
            {
                entity.Save();
                newAttachments.SaveList();

                var hashToAttachmentId = newAttachments.ToLookup(a => a.File.Hash!);

                entity.TextWithImages = ImgRegex.Replace(entity.TextWithImages ?? "", m =>
                {
                    var atts = GetTagAttributes(m);
                    if(atts.TryGetValue("data-hash", out var hash))
                    {
                        atts.Remove("date-hash");
                        var attachment = hashToAttachmentId[hash].FirstOrDefault();
                        if (attachment != null)
                        {
                            atts.Add("data-attachment-id", attachment.Id.ToString());
                        }
                    }

                    return $"<img {atts.ToString(a=> $"{a.Key}=\"{a.Value}\"", " ")}/>";
                });
            }

            return true;
        }
    }

    private static Dictionary<string, string> GetTagAttributes(Match m)
    {
        return m.Groups["key"].Captures().Select(a => a.Value)
        .Zip(m.Groups["value"].Captures().Select(a => a.Value)).ToDictionaryEx(p => p.First, p => p.Second);
    }
}
