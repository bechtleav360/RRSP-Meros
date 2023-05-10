
using Microsoft.AspNetCore.Mvc;

namespace Agile360.App.Development;


public class OAuthController : ControllerBase
{
    [HttpPost("api/oauth-callback")]
    public void OAuthCallkback()
    {

    }
}
