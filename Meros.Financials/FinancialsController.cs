using HtmlAgilityPack;
using Meros.Project;
using Meros.Project.Portfolio;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using Signum.Omnibox;


namespace Meros.Financials;

public class FinancialsController : ControllerBase
{
    [HttpGet("api/finance/getFinancialInfos/{liteKey}")]
    public List<FinancialInfo> GetFinancialInfo(string liteKey)
    {
        var lite = (Lite<IDomainEntity>)Lite.Parse(liteKey).InDB(a => a.ToLite());
        if (lite == null)
            return [];

        lite.AssertAllowed(Signum.Authorization.Rules.TypeAllowedBasic.Read, inUserInterface: true, args: null!); 

        if (lite is Lite<ProjectEntity> prj)
        {
            var domain = prj.RetrieveFromCache();
            return [
                new FinancialInfo
                {
                    Lite = prj,
                    Parent = prj.Parent(),
                    Revenues = domain.Revenues().ToList(),
                    Expenditures = domain.Expenditures().ToList(),
                }
            ];
        }
        else
        {           
            using (AuthLogic.Disable())
            {
                var domain = lite.RetrieveFromCache();
                var revenues = domain.Revenues().ToList();
                var expenditures = domain.Expenditures().ToList();
                
                return revenues.GroupBy(r => r.Project).Select(gr => new FinancialInfo
                {
                    Lite = gr.Key,
                    Parent = gr.Key.Parent(),
                    Revenues = gr.ToList(),
                    Expenditures = expenditures.Where(e => gr.ToList().Any(r => r.Is(e.Revenue))).ToList()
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
