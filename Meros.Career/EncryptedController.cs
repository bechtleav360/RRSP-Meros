using Meros.Career.Protocol;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;

namespace Meros.Career;

public class EncryptedController : ControllerBase
{
    [HttpGet("api/getEncryptedApplicationName")]
    public string? EncryptedApplicationName()
    {
        return CareerLogic.GetEncryptedApplicationName();
    }

    [HttpPost("api/setEncryptedApplicationName")]
    public void ChangeEncryptedApplicationName([FromBody] ChangeKeyRequest changeKey)
    {
        using (var tr = new Transaction())
        {
            if (changeKey.OldEncryptedApplicationName.DefaultText(null) != CareerLogic.GetEncryptedApplicationName().DefaultText(null))
                throw new InvalidOperationException("Invalid Key");

            CareerLogic.SetEncryptedApplicationName(changeKey.NewEncryptedApplicationName);

            changeKey.Protocols.ForEach(p => p.Execute(ProtocolOperation.Save));

            tr.Commit();
        }

    }

}

public class ChangeKeyRequest
{
    public string? OldEncryptedApplicationName;
    public string NewEncryptedApplicationName;
    public List<ProtocolEntity> Protocols;
}
