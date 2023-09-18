using Signum.Files;
using System.Text.RegularExpressions;

namespace Meros.Videos;

public static class TextWithImagesSynchronizer
{
    public static Regex ImgRegex = new Regex(@"<img *(?<atts>.*) */>");
    public static Regex AttRegex = new Regex(@"(?<key>[\w\-]+) *= *""(?<value>[^""]+)""");

    public static bool SynchronizeInlineImages<E, IMG>(E entity,
        Func<Lite<E>, FilePathEmbedded, IMG> newImage,
        Expression<Func<IMG, bool>> attachmentFilter,
        Func<IMG, FilePathEmbedded> getFile,
        FileTypeSymbol symbol)
            where E : Entity, ITextWithImagesEntity
            where IMG : Entity
    {
        var toDeleteAttachments = entity.IsNew ? new Dictionary<PrimaryKey, Lite<IMG>>() :
            Database.Query<IMG>().Where(attachmentFilter).Select(a => a.ToLite()).ToDictionaryEx(a => a.Id);

        List<IMG> newAttachments = new List<IMG>();

        var newText = ImgRegex.Replace(entity.TextWithImages ?? "", m =>
        {
            var atts = AttRegex.Matches(m.Groups["atts"].Value).ToDictionaryEx(a => a.Groups["key"].Value, a => a.Groups["value"].Value);
            var newAtts = atts.ToDictionary();
            if (atts.TryGetValue("data-inlineimage-id", out var attachmentId))
            {
                toDeleteAttachments.Remove(new PrimaryKey(int.Parse(attachmentId)));
            }

            if (atts.TryGetValue("data-binary-file", out var base64Data))
            {
                var bytes = Convert.FromBase64String(base64Data);
                var file = new FilePathEmbedded(symbol, atts.TryGetC("data-file-name") ?? "image.png", bytes);
                var img = newImage(entity.ToLite(entity.IsNew), file);

                newAtts.Remove("data-binary-file");

                if (entity.IsNew)
                {
                    newAtts.Add("data-hash", file.Hash!);
                    newAttachments.Add(img);
                }
                else
                {
                    img.Save();
                    newAtts.Add("data-inlineimage-id", img.Id.ToString());
                }
            }

            return "<img " + newAtts.ToString(a => @$"{a.Key}=""{a.Value}""", " ") + "/>";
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

            var hashToAttachmentId = newAttachments.ToDictionary(a => getFile(a).Hash!, a => a.Id);

            entity.TextWithImages = ImgRegex.Replace(entity.TextWithImages ?? "", m =>
            {
                var newAtts = AttRegex.Replace(m.Groups["atts"].Value, m2 =>
                {
                    if (m2.Groups["key"].Value == "data-hash")
                        return @$"data-inlineimage-id=""{hashToAttachmentId.GetOrThrow(m2.Groups["value"].Value)}""";

                    return m2.Value;
                });

                return "<img " + newAtts + "/>";
            });
        }

        return true;
    }
}
