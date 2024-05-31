using Signum.Authorization;
using Signum.Files;

namespace Meros.Contract;

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class ContractDocumentEntity : Entity
{
    [NotNullValidator(Disabled = true)]
    public Lite<ContractEntity> Contract { get; set; }

    public Lite<UserEntity> User { get; set; }

    public DateTime UploadDate { get; set; }

    [DefaultFileType(nameof(ContractFileType.ContractAttachmentFileType), nameof(ContractFileType))]
    public FilePathEmbedded Document { get; set; }

}

[AutoInit]
public static class ContractDocumentOperation
{
    public static readonly ExecuteSymbol<ContractDocumentEntity> Save;
    public static readonly DeleteSymbol<ContractDocumentEntity> Delete;
}
