using Signum.Authorization;
using System.IO;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Signum.Engine.Sync;
using Meros.Project;

namespace Meros.Planning;

public class ProMTController : ControllerBase
{
    [HttpPost("api/promt/usersPlans")]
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

    [HttpPost("api/promt/savePlans")]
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

    [HttpPost("api/promt/createDefaultPlans")]
    public void CreateDefaultPlans([FromBody, Required] UserWorkLoadModel model)
    {
        //var days = Enumerable.Range(0, 1 + model.EndDate.DayNumber - model.StartDate.DayNumber)
        //  .Select(offset => model.StartDate.AddDays(offset))
        //  .ToList();

        //var user = model.UserOrGroup != null && model.UserOrGroup is Lite<UserEntity> ? model.UserOrGroup : null;
        //var group = model.UserOrGroup != null && model.UserOrGroup is Lite<PlanningGroupEntity> ? model.UserOrGroup : null;

        //var currentPlans = Database.Query<DayPlanEntity>()
        //    .Where(p => p.Date >= model.StartDate && p.Date <= model.EndDate && 
        //        (user == null || p.User.Is(user)) && (group == null || p.User.Entity.PlanningGroups().Any(pg => pg.Is(group))))
        //    .Select(p => new { p.Date, p.User }).GroupToDictionary(a => a.User.Key(), a => a.Date);

        //var newPlans = new List<DayPlanEntity>();

        //using (Transaction tr = new Transaction())
        //{
        //    if(model.UserOrGroup == null)
        //    {                
        //        var defaultPlans = Database.Query<DefaultWeeklyProjectPlanEntity>().GroupToDictionary(d => d.User.Key());

        //        var contracts = Database.Query<UserEntity>().Where(u => u.State != UserState.Deactivated)
        //            .Select(u => new { u, u.Mixin<UserMixin>().Contract!.Entity.AverageWorkDay }).ToDictionary(p => p.u.ToLite().Key(), p => p.AverageWorkDay);

        //        Database.Query<UserEntity>().Where(u => u.State != UserState.Deactivated).ToList().ForEach(u =>
        //        {
        //            var key = u.ToLite().Key();
        //            var up = currentPlans.TryGetC(key);

        //            var projectsPlans = defaultPlans.TryGetC(key)?.Select(dp => new ProjectPlanEmbedded
        //            {
        //                Project = dp.Project,
        //                Label = dp.Label,
        //                Time = dp.Time / 5,
        //            }).ToMList();

        //            contracts.TryGetValue(key, out decimal contract);

        //            var plans = days.Where(d => (up == null || !up.Contains(d)) && d.DayOfWeek != DayOfWeek.Saturday && d.DayOfWeek != DayOfWeek.Sunday)
        //            .Select(d => new DayPlanEntity
        //            { 
        //                User = u.ToLite(),
        //                Date = d,
        //                AvailableTime = contract > 0 ? contract  : 8,
        //                ProjectPlans = projectsPlans != null ? projectsPlans : new MList<ProjectPlanEmbedded>(),                   
        //            }).ToList();
        //            newPlans.AddRange(plans);
        //        });
        //    }
        //    else
        //    {

        //    }
        //    newPlans.BulkInsertQueryIds(p => new {p.User, p.Date});
        //    tr.Commit();
        //}
    }

    [HttpPost("api/promt/exportPlansToExcel")]
    public FileStreamResult ExportPlansToExcel([FromBody, Required] SavePlansRequest request)
    {
        byte[] binaryFile = DayPlanLogic.CreateExcelByAmounts(request);

        var fileName = $"{request.model.UserOrGroup} resource planning.xlsx";

        return MimeMapping.GetFileStreamResult(new MemoryStream(binaryFile), fileName);
    }

    [HttpPost("api/promt/syncOutlookVacations")]
    public Task<string> SyncOutlookVacations([FromBody, Required] string reqToken, CancellationToken token)
    {
        return DayPlanLogic.SyncOutlookEvents(reqToken, token);
    }

    [HttpGet("api/promt/getAbsenceEmailRecipients")]
    public List<string> GetAbsenceEmailRecipients()
    {
        var list = new List<string>
        {
            $"to: {AbsenceTimeLogic.AbsenceEmailAddress ?? AbsenceTimeMessage.AbsenceEmailAddressIsNotConfigured.NiceToString()}",
            $"cc: {AbsenceTimeLogic.HRSupervisor?.Retrieve().Email ?? AbsenceTimeMessage.HRSupervisorEmailIsNotConfigured.NiceToString()}",            
        };

        return list;
    }
}
