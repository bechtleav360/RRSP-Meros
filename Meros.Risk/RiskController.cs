using Signum.Word;
using Microsoft.AspNetCore.Mvc;
using Meros.Project;
using Meros.Protocol;
using System.ComponentModel.DataAnnotations;
using Signum.Authorization;

namespace Meros.Risk;

public class RiskController : ControllerBase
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

    [HttpGet("api/risk/getRiskCategory/{riskType}/{liteKey}/{probability}/{impact}")]
    public RiskCategoryEntity? GetRiskCategory(RiskType riskType, string liteKey, decimal probability, decimal impact)
    {
        var domain = (Lite<IDomainEntity>)Lite.Parse(liteKey);
        var rt = GetRiskTable(domain, riskType);
        return rt?.GetRiskCategory(probability, impact)?.Retrieve();
    }

    RiskCategoryTableEntity? GetRiskTable(Lite<IDomainEntity> domain, RiskType riskType)
    {
        using (AuthLogic.Disable())
        {
            var rm =
                riskType == RiskType.Risk ? domain.InDB(a => ((Entity)a).Mixin<DomainRiskMixin>().RiskManagement!.RiskCategoryTable) :
                riskType == RiskType.Chance ? domain.InDB(a => ((Entity)a).Mixin<DomainRiskMixin>().RiskManagement!.ChanceCategoryTable) :
                throw new UnexpectedValueException(riskType);

            return rm?.RetrieveFromCache();
        }
    }

    [HttpGet("api/risk/getRiskCategoryTable/{riskType}/{liteKey}")]
    public RiskCategoryTableEntity? GetRiskCategory(RiskType riskType, string liteKey)
    {
        var domain = (Lite<IDomainEntity>)Lite.Parse(liteKey);
        return GetRiskTable(domain, riskType);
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



