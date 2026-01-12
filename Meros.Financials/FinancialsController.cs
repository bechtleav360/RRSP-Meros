using Meros.Project;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using Signum.Omnibox;


namespace Meros.Financials;

public class FinancialsController : ControllerBase
{
    [HttpGet("api/finance/getFinancialInfos/{liteKey}")]
    public List<FinancialInfo> GetFinancialInfo(string liteKey)
    {
        var lite = (Lite<IDomainEntity>)Lite.Parse(liteKey).InDB(a => a.ToLite()); // to fill model
        if (lite == null)
            return [];        

        if (lite is Lite<ProjectEntity> prj)
        {
            var project = prj.RetrieveFromCache();
            return [
                new FinancialInfo
                {
                    Lite = prj,
                    Parent = project.Parent(),
                    Revenues = project.Revenues().ToList(),
                    Expenditures = project.Expenditures().ToList(),
                }
            ];
        }
        else
        {
            var member = lite.GetMyMember();
            if (member == null || member.Role.RetrieveFromCache().Mixin<DomainRoleFinancialMixin>().Financial == AccessLevel.None)
                return [];
            
            using (AuthLogic.Disable())
            {
                var revenues = Database.Query<RevenueEntity>().Where(r => r.Project.Entity.Parent().Is(lite) || r.Project.Entity.Parent()!.Parent().Is(lite)).ToList();
                var expenditures = Database.Query<ExpenditureEntity>().Where(r => r.Revenue.Entity.Project.Entity.Parent().Is(lite) || r.Revenue.Entity.Project.Entity.Parent()!.Parent().Is(lite)).ToList();
                return revenues.GroupBy(r => r.Project).Select(gr => new FinancialInfo
                {
                    Lite = gr.Key,
                    Parent = gr.Key.Parent(),
                    Revenues = gr.ToList(),
                    Expenditures = expenditures.Where(e => revenues.Any(r => r.Is(e.Revenue))).ToList()
                }).ToList();
            }
        }
    }


   
}

public class FinancialInfo
{
    public Lite<IDomainEntity> Lite;
    public Lite<IDomainEntity>? Parent;
    public List<RevenueEntity> Revenues;
    public List<ExpenditureEntity> Expenditures;
 }
