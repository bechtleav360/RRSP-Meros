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
using Meros.WorkLogs;
using Microsoft.VisualStudio.Services.Common;
using System.Runtime.Intrinsics.Arm;

namespace Meros.Planning;

public class PlanningController : ControllerBase
{
    [HttpPost("api/planning/usersAbsences")]
    public Dictionary<string, List<UserAbsence>?> UsersAbsences([FromBody, Required] AbsenceOverviewModel model)
    {
        Dictionary<string, List<UserAbsence>?> dic = [];

        if(model.User != null)
        {
            var list = Database.Query<DayPlanEntity>().Where(dp => dp.User.Is(model.User) && dp.Date >= model.StartDate && dp.Date <= model.EndDate &&
                (dp.IsHolidayFromCalendar || dp.OutlookAbsenceTime > 0 || dp.OtherAbsenceTime > 0)).Select(dp => new UserAbsence
                {
                    User = dp.User,
                    Date = dp.Date,
                    IsFullDay = dp.IsHolidayFromCalendar || dp.RemainingTime == 0,
                }).ToList();

            var workLogs = Database.Query<WorkLogEntity>()
                .Where(wl => wl.Task.Is(AbsenceTimeLogic.AbsenceTimeTask) && wl.User.Is(model.User) && wl.Date >= model.StartDate && wl.Date <= model.EndDate)
                .Select(wl => new UserAbsence
                {
                    User = wl.User,
                    Date = wl.Date,
                    IsFullDay = wl.Duration >= wl.User.Entity.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay,
                }).ToList()
                .Where(wl => !list.Any(dp => dp.Date == wl.Date)).ToList();
            list.AddRange(workLogs);
            dic.Add(model.User.Key(), list);
            return dic;
        }

        if (model.UserGroup != null)
        {
            
            var list = (from g in model.UserGroup!.InDB()
                        from dp in Database.Query<DayPlanEntity>()
                        where g.Users.Contains(dp.User) && dp.Date >= model.StartDate && dp.Date <= model.EndDate &&
                            (dp.IsHolidayFromCalendar || dp.OutlookAbsenceTime > 0 || dp.OtherAbsenceTime > 0)
                        select new UserAbsence
                        {
                            User = dp.User,
                            Date = dp.Date,
                            IsFullDay = dp.IsHolidayFromCalendar || dp.RemainingTime == 0,
                        }).ToList();

            var workLogs = (from g in model.UserGroup!.InDB()
                            from wl in Database.Query<WorkLogEntity>()
                            where wl.Task.Is(AbsenceTimeLogic.AbsenceTimeTask) && g.Users.Contains(wl.User) && wl.Date >= model.StartDate && wl.Date <= model.EndDate
                            select new UserAbsence
                            {
                                User = wl.User,
                                Date = wl.Date,
                                IsFullDay = wl.Duration >= wl.User.Entity.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay,
                            }).ToList()
                            .Where(wl => !list.Any(dp => dp.User.Is(wl.User) && dp.Date == wl.Date)).ToList();
            list.AddRange(workLogs);
            
            var uaDic = list.GroupToDictionary(l => l.User);
            foreach (var user in model.UserGroup.Retrieve().Users)
            {
                dic.Add(user.Key(), uaDic.TryGetC(user));                
            };
            return dic;
        }

        if(model.Project != null)
        {
            var list = Database.Query<DayPlanEntity>().Where(dp => dp.User.Entity.Projects().Any(prj => prj.Is(model.Project)) && dp.Date >= model.StartDate && dp.Date <= model.EndDate &&
                (dp.IsHolidayFromCalendar || dp.OutlookAbsenceTime > 0 || dp.OtherAbsenceTime > 0)).Select(dp => new UserAbsence
                {
                    User = dp.User,
                    Date = dp.Date,
                    IsFullDay = dp.IsHolidayFromCalendar || dp.RemainingTime == 0,
                }).ToList();

            var workLogs = Database.Query<WorkLogEntity>()
                .Where(wl => wl.Task.Is(AbsenceTimeLogic.AbsenceTimeTask) && wl.User.Entity.Projects().Any(prj => prj.Is(model.Project)) && wl.Date >= model.StartDate && wl.Date <= model.EndDate)
                .Select(wl => new UserAbsence
                {
                    User = wl.User,
                    Date = wl.Date,
                    IsFullDay = wl.Duration >= wl.User.Entity.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay,
                }).ToList()
                .Where(wl => !list.Any(dp => dp.User.Is(wl.User) && dp.Date == wl.Date)).ToList();
            list.AddRange(workLogs);

            var uaDic = list.GroupToDictionary(l => l.User);
            var users = model.Project.RetrieveFromCache().ProjectMembers().Select(pm => pm.User).ToList();
            foreach (var user in users)
            {
                dic.Add(user.Key(), uaDic.TryGetC(user));
            };

            return dic;
        }

        if (model.OrganizationalUnit != null)
        {
            var list = Database.Query<DayPlanEntity>().Where(dp => dp.User.Entity.Mixin<UserProjectMixin>().OrganizationlUnit.Is(model.OrganizationalUnit) && dp.Date >= model.StartDate && dp.Date <= model.EndDate &&
                (dp.IsHolidayFromCalendar || dp.OutlookAbsenceTime > 0 || dp.OtherAbsenceTime > 0)).Select(dp => new UserAbsence
                {
                    User = dp.User,
                    Date = dp.Date,
                    IsFullDay = dp.IsHolidayFromCalendar || dp.RemainingTime == 0,
                }).ToList();

            var workLogs = Database.Query<WorkLogEntity>()
                .Where(wl => wl.Task.Is(AbsenceTimeLogic.AbsenceTimeTask) && wl.User.Entity.Mixin<UserProjectMixin>().OrganizationlUnit.Is(model.OrganizationalUnit) && wl.Date >= model.StartDate && wl.Date <= model.EndDate)
                .Select(wl => new UserAbsence
                {
                    User = wl.User,
                    Date = wl.Date,
                    IsFullDay = wl.Duration >= wl.User.Entity.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay,
                }).ToList()
                .Where(wl => !list.Any(dp => dp.User.Is(wl.User) && dp.Date == wl.Date)).ToList();
            list.AddRange(workLogs);

            var uaDic = list.GroupToDictionary(l => l.User);
            var users = Database.Query<UserEntity>().Where(u => u.Mixin<UserProjectMixin>().OrganizationlUnit.Is(model.OrganizationalUnit) && u.State == UserState.Active).Select(u => u.ToLite()).ToList();
            foreach (var user in users)
            {
                dic.Add(user.Key(), uaDic.TryGetC(user));
            };

            return dic;
        }

        if (model.Practice != null)
        {
            var list = Database.Query<DayPlanEntity>().Where(dp => dp.User.Entity.Mixin<UserProjectMixin>().Practice.Is(model.Practice) && dp.Date >= model.StartDate && dp.Date <= model.EndDate &&
                (dp.IsHolidayFromCalendar || dp.OutlookAbsenceTime > 0 || dp.OtherAbsenceTime > 0)).Select(dp => new UserAbsence
                {
                    User = dp.User,
                    Date = dp.Date,
                    IsFullDay = dp.IsHolidayFromCalendar || dp.RemainingTime == 0,
                }).ToList();

            var workLogs = Database.Query<WorkLogEntity>()
                .Where(wl => wl.Task.Is(AbsenceTimeLogic.AbsenceTimeTask) && wl.User.Entity.Mixin<UserProjectMixin>().Practice.Is(model.Practice) && wl.Date >= model.StartDate && wl.Date <= model.EndDate)
                .Select(wl => new UserAbsence
                {
                    User = wl.User,
                    Date = wl.Date,
                    IsFullDay = wl.Duration >= wl.User.Entity.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay,
                }).ToList()
                .Where(wl => !list.Any(dp => dp.User.Is(wl.User) && dp.Date == wl.Date)).ToList();
            list.AddRange(workLogs);
            var uaDic = list.GroupToDictionary(l => l.User);
            var users = Database.Query<UserEntity>().Where(u => u.Mixin<UserProjectMixin>().Practice.Is(model.Practice) && u.State == UserState.Active).Select(u => u.ToLite()).ToList();
            foreach (var user in users)
            {
                dic.Add(user.Key(), uaDic.TryGetC(user));
            };

            return dic;
        }

        throw new UnexpectedValueException(model);
    }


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

    [HttpPost("api/planning/hideProjectForPlanning")]
    public void HideProjectForPlanning([FromBody, Required] Lite<ProjectMemberEntity> member)
    {
        using (AuthLogic.Disable())
        {
            var entity = member.Retrieve();
            entity.OnlyForAccess = true;
            entity.HideInMyProject = true;
            entity.Execute(ProjectMemberOperation.Save);
        }
    }

    [HttpPost("api/planning/showProjectForPlanning")]
    public void ShowProjectForPlanning([FromBody, Required] Lite<ProjectMemberEntity> member)
    {
        using (AuthLogic.Disable())
        {
            var entity = member.Retrieve();
            entity.OnlyForAccess = false;
            entity.Execute(ProjectMemberOperation.Save);
        }
    }
}

public class UserAbsence
{
    public Lite<UserEntity> User;
    public DateOnly Date;
    public bool IsFullDay;
}


