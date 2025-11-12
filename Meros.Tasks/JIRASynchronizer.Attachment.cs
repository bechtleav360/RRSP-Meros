using Signum.Authorization;
using Signum.Files;
using System.Diagnostics.CodeAnalysis;
using System.Text.RegularExpressions;

namespace Meros.Tasks;

public partial class JIRASynchronizer
{
    public async Task<byte[]> GetAttachmentContent(string contentURL)
    {
        var response = await client.GetAsync(contentURL);

        var content = await response.Content.ReadAsByteArrayAsync();

        return content;
    }

    public async Task<byte[]> GetAttachmentContentById(string id)
    {
        JiraAttachment attachment = await GetJson<JiraAttachment>(baseURL + "/rest/api/2/attachment/" + id);

        var response = await client.GetAsync(baseURL + "/secure/attachment/" + id + "/" + attachment.Filename);

        var content = await response.Content.ReadAsByteArrayAsync();

        return content;
    }

    [return: NotNullIfNotNull("rawDescription")]
    static string? ReplaceImageTags(string? rawDescription, Dictionary<string, AttachmentEntity> oldAttachments, Lite<TaskEntity> task)
    {
        if (rawDescription == null)
            return null;

        var usedInlineImages = new List<AttachmentEntity>();

        var result = Regex.Replace(rawDescription, "(![^!\r\n]*[|][^!\r\n]*!)", m =>
        {
            using (OperationLogic.AllowSave<AttachmentEntity>())
            {
                var fileName = ExtractFileNameFromImageTag(m.Value);

                if (fileName == null)
                    return m.Value;

                var id = oldAttachments.Values.Where(oa => oa!.File.FileName == fileName && oa.Task.Is(task)).Select(oa => oa.Id).SingleEx();

                return "<img data-attachment-id =\"" + id + "\" alt=\"" + fileName + "\"/>"; 
            }
        });

        return result;
    }

    public static string? ExtractFileNameFromImageTag(string value)
    {
        var raw = value.TryBetween("!", "|") ?? value.TryBetween("!", "!");

        if (raw == null || raw.Contains("http:") || raw.Contains("https:") || raw.Contains("[") ||  raw.Contains("]")) 
            return null;

        raw = raw.Contains("name=") ? ExtractFileName(raw) : raw;

        return raw;
    }

    public int SyncAttachments(JiraIssue issue, Lite<TaskEntity> task, Dictionary<string, AttachmentEntity> oldAttachments)
    {
        using (OperationLogic.AllowSave<AttachmentEntity>())
        {
            var attachmentChanges = Synchronize(
                  "SyncAttachments",
                  newDictionary: issue.Fields!.Attachment.ToDictionaryEx(at => this.project.Mixin<DomainTaskMixin>().Prefix + at.Id!),
                  oldDictionary: oldAttachments.Values.Where(a => a.Type == AttachmentType.File || a.Type == AttachmentType.Image).ToDictionaryEx(o => o.JiraLegacyId!),
                  createNew: (k, n) =>
                  {
                      var dateTimeCreated = n.Created.ToUniversalTime();
                      var bytes = GetAttachmentContent(n.Content!).Result;
                      var fileName = n.Filename!.Contains("name=") ? ExtractFileName(n.Filename!) : n.Filename!;
                      var newAttachment = new AttachmentEntity
                      {
                          CreationDate = dateTimeCreated,
                          Task = task,
                          Type = n.MimeType!.StartsWith("image/") ? AttachmentType.Image : AttachmentType.File,
                          File = new FilePathEmbedded(AttachmentFileType.Attachment, fileName, bytes),
                          User = AuthLogic.SystemUser!.ToLite(),
                          JiraLegacyId = k,
                      }.Save();

                      oldAttachments.Add(newAttachment.JiraLegacyId!, newAttachment!);

                      return true;
                  },
                  removeOld: (k, o) =>
                  {
                      o.Delete();
                      SafeConsole.WriteColor(ConsoleColor.Red, '.');

                      return true;
                  },
                  merge: (k, n, o) =>
                  {
                      return false;
                  },
                  changeState: false);

            return attachmentChanges;
        }
    }

    public static string ExtractFileName(string oldFileName)
    {
        var fileName = oldFileName.Between("name=", "&");

        return fileName;
    }
}

public class JiraAttachment
{
    public string? Id { get; set; }

    public string? Filename { get; set; }

    public string? MimeType { get; set; }

    public int Size { get; set; }

    public DateTime Created { get; set; }

    public JiraAuthor? Author { get; set; }

    public string? Content { get; set; }
}
