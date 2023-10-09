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
        var risk = Lite.Create<ProjectRiskEntity>(projectRiskId).Retrieve();
        var template = risk.ReportTemplate();
        if (template == null)
            return onlyPercent ? ProjectRiskLogic.RiskManagementPercentReportTemplate : ProjectRiskLogic.RiskManagementReportTemplate;
        return onlyPercent ? template!.OnlyPercentTemplate : template.Template;
    }

    [HttpGet("api/risk/getRiskCategory/{projectId}/{probability}/{impact}")]
    public RiskCategoryEntity? GetRiskCategory(int projectId, decimal probability, decimal impact)
    {
        var rm = Lite.Create<ProjectEntity>(projectId).RetrieveFromCache().Mixin<ProjectRiskMixin>().RiskManagement;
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
        Expression<Func<IProjectMember, bool>> Already = ipm =>
        ipm is ProjectMemberEntity ? Database.Query<ProjectMemberEntity>().Any(pm => pm.Project.Is(request.project) && pm.User.Is(((ProjectMemberEntity)ipm)!.User)) :
        ipm is ExternalProjectMemberEntity ? Database.Query<ExternalProjectMemberEntity>().Any(epm => epm.Project.Is(request.project) && epm.SimilarTo((ExternalProjectMemberEntity)ipm)) :
        false;

        if (request.risks.HasItems())
        {
            var reporters = Database.Query<ProjectRiskEntity>()
                .Where(pr => request.risks.Contains(pr.ToLite()))
                .Where(pr => pr.RiskReporter != null && !Already.Evaluate(pr.RiskReporter.Entity))
                .Select(pp => pp.RiskReporter!)
                .ToList();

            var owners = Database.Query<ProjectRiskEntity>()
                .Where(pr => request.risks.Contains(pr.ToLite()))
                .Where(pr => pr.RiskOwner != null && !Already.Evaluate(pr.RiskOwner.Entity))
                .Select(pp => pp.RiskOwner!)
                .ToList();

            var combination = reporters.Union(owners).Distinct().ToList();

            return new MissingMembersModel
            {
                Members = combination.OfType<Lite<ProjectMemberEntity>>().ToMList(),
                ExternalMembers = combination.OfType<Lite<ExternalProjectMemberEntity>>().ToMList()
            };
        }

        throw new Exception("Unexpected points and meetings");
    }
}

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
public class RiskMissingMemberRequest
{
    public Lite<ProjectRiskEntity>[]? risks;
    public Lite<ProjectEntity>? project;
}

#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.



