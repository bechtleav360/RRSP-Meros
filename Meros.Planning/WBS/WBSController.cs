using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.Engine.Sync;
using Meros.Project;
using Meros.Planning.WBS;

namespace Meros.Planning.WBS;

public class WBSController : ControllerBase
{
    [HttpGet("api/wbs/getWBS/{projectId}")]
    public List<WBSItemInfo> GetWBS(int projectId)
    {
        var project = Lite.Create<ProjectEntity>(projectId);
        var items = Database.Query<WBSItemEntity>().Where(w => w.Project.Id == projectId).OrderBy(w => w.Route).Select(w => new WBSItemInfo {Entity = w, Level= (int)w.Route.GetLevel() }).ToList();
        if(items.Any())
        {
            var last = items.Last();
            items.Add(new WBSItemInfo { Entity = new WBSItemEntity { Project = project, Parent = last?.Entity.Parent }, Level = last?.Level ?? 1 });
        }
        else
            items.Add(new WBSItemInfo { Entity = new WBSItemEntity { Project = project}, Level = 1 });
        return items;
    }

    [HttpPost("api/wbs/addWBSItem")]
    public bool AddWBSItem([FromBody, Required] WBSItemRequest request)
    {
        return WBSLogic.AddWBSItem(request);
    }
}

public class WBSItemInfo
{
    public WBSItemEntity Entity { get; set; }
    public int Level { get; set; }
}
