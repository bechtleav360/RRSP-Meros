using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using System.ComponentModel.DataAnnotations;

namespace Meros.Contract;

public class ContractController : ControllerBase
{
    [HttpPost("api/contract/updateByLastUser")]
    public string? GetUpdatedByLastUser([FromBody, Required] Lite<ContractEntity> contract)
    {
        return contract.Retrieve().LastUpdatedByUser();
    }
}
