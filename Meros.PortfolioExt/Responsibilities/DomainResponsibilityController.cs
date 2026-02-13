using Meros.PortfolioExt.PlanOverview;
using Meros.Project;
using Meros.Project.Portfolio;
using Meros.Project.Program;
using Microsoft.AspNetCore.Mvc;
using Signum.Authorization;
using Signum.Utilities.ExpressionTrees;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PortfolioExt.Responsibilities;

public class DomainResponsibilityController : ControllerBase
{

    [HttpGet("api/domain/reportingParents/{liteKey}")]
    public List<ReportingParentInfo> GetReportingParentsInfo(string liteKey)
    {
        var lite = Lite.Parse<IDomainEntity>(liteKey);
        List<ReportingParentInfo> list = [];

        var parent = lite.RetrieveFromCache().Parent()?.RetrieveFromCache();
        if (parent != null)
            list.Add(new ReportingParentInfo
            {
                Parent = parent.ToLite(),
                Name = parent is ProgramEntity ? ((ProgramEntity)parent).Name : ((PortfolioEntity)parent).Name,
                Responsible = parent is ProgramEntity ? ((ProgramEntity)parent).Manager?.ToString() : ((PortfolioEntity)parent).Responsible?.ToString(),
                DirectParent = true
            });

        
        
        if (Schema.Current.Tables.ContainsKey(typeof(DomainReportingParentEntity)))
        {
            var programs = (from rp in Database.Query<DomainReportingParentEntity>().Where(rp => rp.Child.Is(lite)).DisableQueryFilter()
                            let repParennt = rp.Parent.Entity
                            select new ReportingParentInfo
                            {
                                Parent = rp.Parent,
                                Name = repParennt is ProgramEntity ? ((ProgramEntity)repParennt).Name : ((PortfolioEntity)repParennt).Name,
                                Responsible = repParennt is ProgramEntity ? ((ProgramEntity)repParennt).Manager!.ToString() : ((PortfolioEntity)repParennt).Responsible!.ToString(),
                            }).ToList();

            list.AddRange(programs);
        }

        return list;
    }

}


public class ReportingParentInfo
{
    public Lite<IDomainEntity> Parent;
    public string Name;
    public string? Responsible;
    public bool DirectParent;
}
