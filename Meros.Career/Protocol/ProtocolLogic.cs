using Signum.Files;

namespace Meros.Career.Protocol;

public static class ProtocolLogic
{
    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm attachment)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProtocolEntity>()
                .WithSave(ProtocolOperation.Save)
                .WithDelete(ProtocolOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.AgreedOn,
                    e.Type,
                    e.Title
                });

            FileTypeLogic.Register(ProtocolFileType.ProtocolAttachment, attachment);
        }
    }
}
