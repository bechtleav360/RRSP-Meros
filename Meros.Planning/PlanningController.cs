using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.Engine.Sync;
using Meros.Project;

namespace Meros.Planning;

public class ProMTController : ControllerBase
{
    [HttpPost("api/planning/usersPlans")]
    public List<DayPlanEntity> UsersPlans([FromBody, Required] ResourcePlanRequest model)
    {
        return GetRangePlans(model);
    }

    private static List<DayPlanEntity> GetRangePlans(ResourcePlanRequest model)
    {
        if (model.UserOrGroup is Lite<UserEntity> u)
        {
            return Database.Query<DayPlanEntity>().Where(p => p.User.Is(u) && p.Date >= model.StartDate && p.Date <= model.EndDate).ToList();
        }

        if (model.UserOrGroup is Lite<PlanningGroupEntity> pg)
        {
            return (from g in pg.InDB()
                    from d in Database.Query<DayPlanEntity>()
                    where g.Users.Contains(d.User) && d.Date >= model.StartDate && d.Date <= model.EndDate
                    select d).ToList();
        }

        throw new UnexpectedValueException(model.UserOrGroup);
    }

    [HttpPost("api/planning/savePlans")]
    public void SavePlans([FromBody, Required] SavePlansRequest request)
    {
        var model = request.model;
        var newPlan = request.plans.ToDictionary(p => (p.Date, p.User));

        var oldPlan = GetRangePlans(model).ToDictionary(p => (p.Date, p.User));

        using (Transaction tr = new Transaction())
        {
            Synchronizer.Synchronize(
               newPlan,
               oldPlan,
                (d, np) => np.Execute(DayPlanOperation.Save),
                (d, op) => op.Delete(DayPlanOperation.Delete),
                (d, np, op) =>
                {
                    if (np.IsNew)
                        op.Delete(DayPlanOperation.Delete);

                    if (GraphExplorer.IsGraphModified(np))
                        np.Execute(DayPlanOperation.Save);
                });

            tr.Commit();
        }
    }

    [HttpPost("api/planning/exportPlansToExcel")]
    public FileStreamResult ExportPlansToExcel([FromBody, Required] SavePlansRequest request)
    {
        byte[] binaryFile = PlanningLogic.CreateExcelByAmounts(request);

        var fileName = $"{request.model.UserOrGroup} resource planning.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }

    [HttpPost("api/planning/syncOutlookVacations")]
    public Task<string> SyncOutlookVacations([FromBody, Required] string reqToken, CancellationToken token)
    {
        return PlanningLogic.SyncOutlookEvents(reqToken, token);
    }

    [HttpGet("api/planning/getAbsenceEmailRecipients")]
    public List<string> GetAbsenceEmailRecipients()
    {
        var list = new List<string>
        {
            AbsenceTimeLogic.AbsenceEmailAddress ?? AbsenceTimeMessage.AbsenceEmailAddressIsNotConfigured.NiceToString(),
            AbsenceTimeLogic.HRSupervisor?.Retrieve().Email ?? AbsenceTimeMessage.HRSupervisorEmailIsNotConfigured.NiceToString(),            
        };

        return list;
    }

    [HttpGet("api/planning/getWBS/{projectId}")]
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

    [HttpPost("api/planning/addWBSItem")]
    public bool AddWBSItem([FromBody, Required] WBSItemRequest request)
    {
        return WBSItemLogic.AddWBSItem(request);
    }

    [HttpPost("api/planning/exportRASCIToExcel")]
    public FileStreamResult ExportRASCIToExcel([FromBody, Required] Lite<ProjectRASCIMatrixEntity> rasci)
    {
        var entity = rasci.Retrieve();
        byte[] binaryFile = RasciMatrixLogic.CreateExcel(entity);

        var fileName = $"{entity.Name}.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }
}

public class WBSItemInfo
{
    public WBSItemEntity Entity { get; set; }
    public int Level { get; set; }
}
