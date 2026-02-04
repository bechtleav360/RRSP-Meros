using Meros.PlanningWork.DayPlan;
using Meros.Project;
using Meros.WorkLogs;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Meros.PlanningWork.Absence;

public class AbsencesController : ControllerBase
{
    [HttpPost("api/planning/usersAbsences")]
    public Dictionary<string, List<UserAbsence>?> UsersAbsences([FromBody, Required] AbsenceOverviewModel model)
    {
        Dictionary<string, List<UserAbsence>?> dic = [];

        if (model.User != null)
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
            }
            ;
            return dic;
        }

        if (model.Project != null)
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
            var users = model.Project.RetrieveFromCache().Members().Select(pm => pm.User).ToList();
            foreach (var user in users)
            {
                dic.Add(user.Key(), uaDic.TryGetC(user));
            }
            ;

            return dic;
        }

        if (model.OrganizationalUnit != null)
        {
            var list = Database.Query<DayPlanEntity>().Where(dp => dp.User.Entity.Mixin<UserProjectMixin>().OrganizationalUnit.Is(model.OrganizationalUnit) && dp.Date >= model.StartDate && dp.Date <= model.EndDate &&
                (dp.IsHolidayFromCalendar || dp.OutlookAbsenceTime > 0 || dp.OtherAbsenceTime > 0)).Select(dp => new UserAbsence
                {
                    User = dp.User,
                    Date = dp.Date,
                    IsFullDay = dp.IsHolidayFromCalendar || dp.RemainingTime == 0,
                }).ToList();

            var workLogs = Database.Query<WorkLogEntity>()
                .Where(wl => wl.Task.Is(AbsenceTimeLogic.AbsenceTimeTask) && wl.User.Entity.Mixin<UserProjectMixin>().OrganizationalUnit.Is(model.OrganizationalUnit) && wl.Date >= model.StartDate && wl.Date <= model.EndDate)
                .Select(wl => new UserAbsence
                {
                    User = wl.User,
                    Date = wl.Date,
                    IsFullDay = wl.Duration >= wl.User.Entity.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay,
                }).ToList()
                .Where(wl => !list.Any(dp => dp.User.Is(wl.User) && dp.Date == wl.Date)).ToList();
            list.AddRange(workLogs);

            var uaDic = list.GroupToDictionary(l => l.User);
            var users = Database.Query<UserEntity>().Where(u => u.Mixin<UserProjectMixin>().OrganizationalUnit.Is(model.OrganizationalUnit) && u.State == UserState.Active).Select(u => u.ToLite()).ToList();
            foreach (var user in users)
            {
                dic.Add(user.Key(), uaDic.TryGetC(user));
            }
            ;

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
            }
            ;

            return dic;
        }

        throw new UnexpectedValueException(model);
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

}

public class UserAbsence
{
    public Lite<UserEntity> User;
    public DateOnly Date;
    public bool IsFullDay;
}

public class AbsenceOverviewModel : ModelEntity
{
    public Lite<UserEntity>? User { get; set; }
    public Lite<PlanningGroupEntity>? UserGroup { get; set; }
    public Lite<ProjectEntity>? Project { get; set; }
    public OrganizationalUnitEntity? OrganizationalUnit { get; set; }
    public Lite<PracticeEntity>? Practice { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }
}
