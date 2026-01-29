using DocumentFormat.OpenXml.EMMA;
using Meros.Project;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using Signum.Engine.Sync;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Meros.PlanningWork.DayPlan;

public class DayPlanController : ControllerBase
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

        if (model.UserOrGroup is Lite<ProjectEntity> proj)
        {
            return (from m in proj.InDB()
                    from d in Database.Query<DayPlanEntity>()
                    where m.InvolvedUsers().Any(pm => pm.Is(d.User)) && d.Date >= model.StartDate && d.Date <= model.EndDate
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

    [HttpPost("api/planning/savePlansUser")]
    public List<DayPlanEntity> SavePlansUser([FromBody, Required] SavePlansUserRequest request)
    {
        var minDate = request.plans.Min(a => a.Date);
        var maxDate = request.plans.Max(a => a.Date);

        var newPlan = request.plans.ToDictionary(p => p.Date);

        var oldPlan = Database.Query<DayPlanEntity>()
            .Where(p => p.User.Is(request.user) && minDate <= p.Date && p.Date <= maxDate)
            .ToList()
            .Where(p => newPlan.ContainsKey(p.Date))
            .ToDictionary(a => a.Date);

        newPlan.Extract((d, a) => a.IsTrivial());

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

        return newPlan.Values.ToList();
    }

    [HttpPost("api/planning/exportPlansToExcel")]
    public FileStreamResult ExportPlansToExcel([FromBody, Required] SavePlansRequest request)
    {
        byte[] binaryFile = DayPlanLogic.CreateExcelByAmounts(request);

        var fileName = $"{request.model.UserOrGroup} resource planning.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }

    [HttpPost("api/planning/syncOutlookVacations")]
    public Task<string> SyncOutlookVacations([FromBody, Required] string reqToken, CancellationToken token)
    {
        return DayPlanLogic.SyncOutlookEvents(reqToken, token);
    }

    [HttpPost("api/planning/hideProjectForPlanning")]
    public void HideProjectForPlanning([FromBody, Required] Lite<MemberEntity> member)
    {
        using (AuthLogic.Disable())
        {
            var entity = member.Retrieve();
            entity.OnlyForAccess = true;
            entity.Execute(MemberOperation.Save);
        }
    }

    [HttpPost("api/planning/showProjectForPlanning")]
    public void ShowProjectForPlanning([FromBody, Required] Lite<MemberEntity> member)
    {
        using (AuthLogic.Disable())
        {
            var entity = member.Retrieve();
            entity.OnlyForAccess = false;
            entity.Execute(MemberOperation.Save);
        }
    }
}
