using Signum.Word;
using Microsoft.AspNetCore.Mvc;
using Meros.Project;
using Meros.Protocol;
using System.ComponentModel.DataAnnotations;

namespace Meros.Risk;

public class ProMTController : ControllerBase
{
    [HttpGet("api/risk/getRiskTemplate/{projectRiskId}/{onlyPercent}")]
    public Lite<WordTemplateEntity>? GetRiskTemplate(int projectRiskId, bool onlyPercent)
    {
        var risk = Lite.Create<RiskEntity>(projectRiskId).Retrieve();
        var template = risk.ReportTemplate();
        if (template == null)
            return onlyPercent ? RiskLogic.RiskManagementPercentReportTemplate : RiskLogic.RiskManagementReportTemplate;
        return onlyPercent ? template!.OnlyPercentTemplate : template.Template;
    }

    [HttpGet("api/risk/getRiskCategory/{liteKey}/{probability}/{impact}")]
    public RiskCategoryEntity? GetRiskCategory(string liteKey, decimal probability, decimal impact)
    {
        var rm = Lite.Parse(liteKey).Retrieve().Mixin<ProjectRiskMixin>().RiskManagement;
        if (rm != null && rm.RiskCategoryTable != null)
        {
            var rct = rm.RiskCategoryTable!.RetrieveFromCache();

            return rct.GetRiskCategory(probability, impact)?.Retrieve();
        }
        return null;
    }

    [HttpPost("api/risk/getRiskMissingMembers")]
    public MissingMembersModel GetRiskMissingMembers([FromBody, Required] RiskMissingMemberRequest request)
    {
        Expression<Func<IDomainMember, bool>> Already = ipm =>
        ipm is MemberEntity ? Database.Query<MemberEntity>().Any(pm => pm.Domain.Is(request.project) && pm.User.Is(((MemberEntity)ipm)!.User)) :
        ipm is ExternalMemberEntity ? Database.Query<ExternalMemberEntity>().Any(epm => epm.Domain.Is(request.project) && epm.SimilarTo((ExternalMemberEntity)ipm)) :
        false;

        if (request.risks.HasItems())
        {
            var reporters = Database.Query<RiskEntity>()
                .Where(pr => request.risks.Contains(pr.ToLite()))
                .Where(pr => pr.RiskReporter != null && !Already.Evaluate(pr.RiskReporter.Entity))
                .Select(pp => pp.RiskReporter!)
                .ToList();

            var owners = Database.Query<RiskEntity>()
                .Where(pr => request.risks.Contains(pr.ToLite()))
                .Where(pr => pr.RiskOwner != null && !Already.Evaluate(pr.RiskOwner.Entity))
                .Select(pp => pp.RiskOwner!)
                .ToList();

            var combination = reporters.Union(owners).Distinct().ToList();

            return new MissingMembersModel
            {
                Members = combination.OfType<Lite<MemberEntity>>().ToMList(),
                ExternalMembers = combination.OfType<Lite<ExternalMemberEntity>>().ToMList()
            };
        }

        throw new Exception("Unexpected points and meetings");
    }
}

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
public class RiskMissingMemberRequest
{
    public Lite<RiskEntity>[]? risks;
    public Lite<ProjectEntity>? project;
}

#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.



