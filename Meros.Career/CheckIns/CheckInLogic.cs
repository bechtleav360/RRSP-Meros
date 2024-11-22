using Signum.Files;

namespace Meros.Career.CheckIn;

public static class CheckInLogic
{
    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm attachment)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<CheckInEntity>()
                .WithSave(CheckInOperation.Save)
                .WithDelete(CheckInOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.AgreedOn,
                    e.Type,
                    e.Title
                });

            FileTypeLogic.Register(CheckInFileType.CheckInAttachment, attachment);
        }
    }
}
