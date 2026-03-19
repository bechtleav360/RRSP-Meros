using DocumentFormat.OpenXml.EMMA;
using Meros.Project;
using Meros.Project.Orders;
using Meros.WorkLogs;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using Signum.Engine.Sync;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace Meros.PlanningWork.DayPlan;

public class DayPlanController : ControllerBase
{


    [HttpPost("api/planning/usersPlans")]
    public List<DayPlanEntity> UsersPlans([FromBody, Required] UserPlanningRequest model)
    {
        var result = Database.Query<DayPlanEntity>().Where(p => p.User.Is(model.User)).Where(p => p.Date >= model.StartDate && p.Date <= model.EndDate).ToList();

        return result;
    }

    [HttpPost("api/planning/overviewPlans")]
    public OverviewPlanResponse OverviewPlans([FromBody, Required] OverviewPlanRequest model)
    {

        var query = model.UserOrGroup switch
        {
            Lite<UserEntity> u => Database.Query<DayPlanEntity>().Where(p => p.User.Is(u)),
            Lite<PlanningGroupEntity> pg => Database.Query<DayPlanEntity>().Where(p => p.User.Entity.PlanningGroups().Any(p => p.Is(pg))),
            Lite<OrganizationalUnitEntity> ou => Database.Query<DayPlanEntity>().Where(p => p.User.Entity.Mixin<UserProjectMixin>().OrganizationalUnit.Is(ou)),
            var b => throw new UnexpectedValueException(b)
        };

        var result = query.Where(p => p.Date >= model.StartDate && p.Date <= model.EndDate);

        var dicDates = result.GroupBy(a => new { a.User, Date = model.ViewType == OverviewViewType.Monthly ? a.Date.MonthStart() : a.Date.WeekStart() })
            .Select(g => new
            {
                g.Key.User,
                g.Key.Date,
                OutlookAbsenceTime = g.Sum(a => a.OutlookAbsenceTime),
                OtherAbsenceTime = g.Sum(a => a.OtherAbsenceTime),
                OpenForWorkTime = g.Sum(a => a.OpenForWorkTime),
            })
            .ToList()
            .GroupAggregateToDictionary(a => a.User, a => a.ToDictionaryEx(a => a.Date));



        var listDomainTime = (from dt in result
                              from dp in dt.DomainPlans
                              let date = model.ViewType == OverviewViewType.Monthly ? dt.Date.MonthStart() : dt.Date.WeekStart()
                              group dp by new { dt.User, date, dp.Domain } into g
                              select new
                              {
                                  g.Key.User,
                                  g.Key.date,
                                  g.Key.Domain,
                                  g.Key.Domain.Entity.Mixin<DomainWorkLogMixin>().TypicalOrderType,
                                  TotalTime = g.Sum(a => a.Time)
                              })
                          .ToList();


        var dicDomains = listDomainTime
                          .GroupAggregateToDictionary(a => a.User, a => a.GroupAggregateToDictionary(a => a.date, gr => gr.ToDictionaryEx(a => a.Domain, a => a.TotalTime)));


        return new OverviewPlanResponse
        {
            Domains = listDomainTime
            .Select(a => new { a.Domain, a.TypicalOrderType })
            .Distinct()
            .Select(a => new DomainWithType { Domain = a.Domain, TypicalOrderType = a.TypicalOrderType })
            .ToList(),

            Plans = dicDates.OuterJoinDictionaryCC(dicDomains, (key, d1, d2) => new UserPlanningResponse
            {
                User = key,
                Times = d1!.OuterJoinDictionaryCC(d2 ?? new(), (timeKey, timeVal1, timeVal2) => new TimeResponse
                {
                    OutlookAbsenceTime = timeVal1?.OutlookAbsenceTime ?? 0,
                    OtherAbsenceTime = timeVal1?.OtherAbsenceTime ?? 0,
                    OpenForWorkTime = timeVal1?.OpenForWorkTime ?? 0,
                    DomainTimes = timeVal2?.SelectDictionary(d => d.Key(), t => t)
                })
            }).Values.ToList()
        };
    }


    public class OverviewPlanResponse
    {
        public List<DomainWithType> Domains;
        public List<UserPlanningResponse> Plans;
    }

    public class DomainWithType
    {
        public Lite<IDomainEntity> Domain;
        public OrderPositionType TypicalOrderType;
    }

    public class UserPlanningResponse
    {
        public Lite<UserEntity> User;
        public Dictionary<DateOnly, TimeResponse> Times;
    }

    public class TimeResponse
    {
        [JsonIgnore(Condition =  JsonIgnoreCondition.WhenWritingDefault)]
        public decimal OutlookAbsenceTime;
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
        public decimal OtherAbsenceTime;
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
        public decimal OpenForWorkTime;
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public Dictionary<string, decimal>? DomainTimes;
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


    [HttpPost("api/planning/syncOutlookVacations")]
    public Task<string> SyncOutlookVacations([FromBody, Required] string reqToken, CancellationToken token)
    {
        return DayPlanLogic.SyncOutlookEvents(reqToken, token);
    }
}

public class SavePlansUserRequest
{
    public Lite<UserEntity> user;
    public List<DayPlanEntity> plans;
}
