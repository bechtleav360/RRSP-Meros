using Meros.Project;
using Meros.Protocol;
using Meros.Risk;
using Meros.StatusReport;

namespace Meros.PortfolioExt;

public static class StatusReportExtraLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            new Graph<MilestoneEntity>.Execute(StatusReportExtraOperation.AddMilestoneToProjectStatusReport)
            {
                CanExecute = e =>
                {
                    if (e.Project.RetrieveFromCache().LastStatusReport() == null)
                        return ProjectMessage.ThereIsNotAnyProjectStatusReportForThisProject.NiceToString();
                    if (e.Project.IsEncrypted())
                        return ProjectMessage.ProjectEncrypted.NiceToString();
                    return null;
                },
                Execute = (e, _) =>
                {
                    var psr = e.Project.RetrieveFromCache().LastStatusReport()!;
                    psr.RecentMilestones.Add(new MilestoneEmbedded
                    {
                        Milestone = e.Name,
                        TargetDate = e.TargetDate
                    });
                    psr.Execute(StatusReportOperation.Save);
                },
            }.Register();

            new Graph<RiskEntity>.Execute(StatusReportExtraOperation.AddRiskToProjectStatusReport)
            {
                CanExecute = e =>
                {
                    if (e.Domain is Lite<ProjectEntity> pr)
                    {
                        if (!e.MeasureDescription().HasText())
                            return ProjectRiskMessage.MeasureIsNotDefined.NiceToString();
                        if (!e.RiskDescription.HasText())
                            return ValidationMessage._0IsEmpty.NiceToString(ModifiableEntity.NicePropertyName(() => e.RiskDescription));
                        if (pr.RetrieveFromCache().LastStatusReport() == null)
                            return ProjectMessage.ThereIsNotAnyProjectStatusReportForThisProjectAndThisCustomer.NiceToString();
                        return null;
                    }
                    else
                        return ProjectMessage.NeedsAProject.NiceToString();
                },
                Execute = (e, _) =>
                {
                    var psr = ((Lite<ProjectEntity>)e.Domain).RetrieveFromCache().LastStatusReport()!;
                    psr.TopRisksAndIssues.Add(new RiskOrIssueEmbedded
                    {
                        Type = RiskOrIssueType.Risk,
                        RiskOrIssue = e.RiskDescription!.Etc(150),
                        MitigationMeasure = e.MeasureDescription()!.Etc(150)
                    });
                    psr.Execute(StatusReportOperation.Save);
                },
            }.Register();
        }
    }

  
}
