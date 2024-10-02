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

            foreach (var item in changeKey.UserChanges)
            {
                var old = item.User.InDB(a => a.Mixin<UserCareerMixin>().EncryptedUserKey);
                if (old != item.OldEncryptedUserKey)
                    throw new InvalidOperationException("Unable to update " + item.User);

                var count = item.User.InDB()
                    .UnsafeUpdate(a => a.Mixin<UserCareerMixin>().EncryptedUserKey, a => item.NewEncryptedUserKey);

                if (count == 0)
                    throw new InvalidOperationException("No update made for " + item.User);
            }

            changeKey.Protocols.ForEach(p => p.Execute(ProtocolOperation.Save));

            tr.Commit();
        }

    }

}

public class ChangeKeyRequest
{
    public string? OldEncryptedApplicationName;
    public string NewEncryptedApplicationName;
    public List<UserChange> UserChanges;
    public List<ProtocolEntity> Protocols;
}

public class UserChange
{
    public Lite<UserEntity> User;
    public string OldEncryptedUserKey;
    public string NewEncryptedUserKey;
}
