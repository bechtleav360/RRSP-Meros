using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.Engine.Sync;
using Meros.Project;
using Aspose.Pdf.Operators;
using Microsoft.AspNetCore.Builder;
using System.Reflection.Metadata;
using Meros.Planning.BusinessCase;
using Signum.Processes;

namespace Meros.Planning;

public class PlanningController : ControllerBase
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

    [HttpPost("api/planning/exportRASCIToExcel")]
    public FileStreamResult ExportRASCIToExcel([FromBody, Required] Lite<ProjectRASCIMatrixEntity> rasci)
    {
        var entity = rasci.Retrieve();
        byte[] binaryFile = RasciMatrixLogic.CreateExcel(entity);

        var fileName = $"{entity.Name}.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }

    [HttpGet("api/planning/getProjectCharterPropertyRoutes")]
    public List<PropertyRouteEntity> GetProjectCharterPropertyRoutes()
    {
        var list = new List<PropertyRouteEntity>
        {
            PropertyRoute.Construct((ProjectCharterEntity pc) => pc.Method).ToPropertyRouteEntity(),
            PropertyRoute.Construct((ProjectCharterEntity pc) => pc.Summary).ToPropertyRouteEntity(),
            PropertyRoute.Construct((ProjectCharterEntity pc) => pc.ChangeManagement).ToPropertyRouteEntity(),
            PropertyRoute.Construct((ProjectCharterEntity pc) => pc.ConfigurationManagement).ToPropertyRouteEntity(),
            PropertyRoute.Construct((ProjectCharterEntity pc) => pc.BusinessImplementation).ToPropertyRouteEntity(),
            PropertyRoute.Construct((ProjectCharterEntity pc) => pc.RoleDescription).ToPropertyRouteEntity()
        };
        
        return list;
    }
}


