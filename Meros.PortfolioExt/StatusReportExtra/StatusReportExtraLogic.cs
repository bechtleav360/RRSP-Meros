using Meros.Project;
using Meros.Protocol;
using Meros.Risk;
using Meros.StatusReport;
using Signum.API;

namespace Meros.PortfolioExt.StatusReportExtra;

public static class StatusReportExtraLogic
{
    [AutoExpressionField]
    public static decimal AllocatedBudget(this PortfolioEntity e) =>
        As.Expression(() => e.SubPortfolios().Sum(a => a.Budget()) + e.Programs().Sum(b => b.Budget()) + e.Projects().Sum(b => b.Budget()));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        ReflectionServer.RegisterLike(typeof(StatusReportExtraOperation), () =>
        Schema.Current.IsAllowed(typeof(MilestoneEntity), true) == null ||
        Schema.Current.IsAllowed(typeof(RiskEntity), true) == null
        );

        QueryLogic.Expressions.Register((PortfolioEntity p) => p.AllocatedBudget(), PortfolioMessage.AllocatedBudget).Do(p => p.ForceUnit = "€");

        new Graph<MilestoneEntity>.Execute(StatusReportExtraOperation.AddMilestoneToProjectStatusReport)
        {
            CanExecute = e =>
            {
                if (e.Domain.RetrieveFromCache().LastStatusReport() == null)
                    return ProjectMessage.ThereIsNotAnyProjectStatusReportForThisProject.NiceToString();
                if (e.Domain is Lite<ProjectEntity> proj && proj.IsEncrypted())
                    return ProjectMessage.ProjectEncrypted.NiceToString();
                return null;
            },
            Execute = (e, _) =>
            {
                var psr = e.Domain.RetrieveFromCache().LastStatusReport()!;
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
                        return RiskMessage.MeasureIsNotDefined.NiceToString();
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
