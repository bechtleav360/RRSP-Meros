namespace Meros.Career;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class CertificateEntity : Entity
{


}

[AutoInit]
public static class CertificateOperation
{
    public static readonly ExecuteSymbol<CertificateEntity> Save;
    public static readonly DeleteSymbol<CertificateEntity> Delete;
}
