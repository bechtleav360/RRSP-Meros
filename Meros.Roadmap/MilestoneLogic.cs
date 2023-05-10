using Agile360.ProMT;

namespace Agile360.ProMT;

public static class MilestoneLogic
{
    [AutoExpressionField]
    public static ProjectRiskEntity? MilestoneRisk(this MilestoneEntity e) =>
        As.Expression(() => Database.Query<ProjectRiskEntity>().Where(pr => pr.Milestone.Is(e)).FirstOrDefault());

    [AutoExpressionField]
    public static ProjectStatusReportEntity? LastProjectStatusReport(this MilestoneEntity e) => As.Expression(() =>
        Database.Query<ProjectStatusReportEntity>().Where(psr => psr.Project.Is(e.Project) && psr.IsLast).FirstOrDefault());

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<MilestoneEntity>()
                .WithExpressionTo(m => m.MilestoneRisk())
                .WithExpressionTo(m => m.LastProjectStatusReport())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.TargetDate,
                    e.Responsible,
                    e.Project
                });

            MilestoneGraph.Register();
        }
    }

    public class MilestoneGraph : Graph<MilestoneEntity>
    {
        public static void Register()
        {
            new Execute(MilestoneOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    if (e.AddToRisk && e.MilestoneRisk() == null)
                    {
                        e.Save();
                        e.ConstructFrom(ProjectRiskOperation.CreateRiskFromMilestone);
                    }
                },
            }.Register();

            new Execute(MilestoneOperation.AddToProjectStatusReport)
            {
                CanExecute = e =>
                {
                    if (e.LastProjectStatusReport() == null)
                        return MilestoneMessage.ThereIsNotAnyProjectStatusReportForThisProject.NiceToString();
                    return null;
                },
                Execute = (e, _) =>
                {
                    var psr = e.LastProjectStatusReport()!;
                    psr.RecentMilestones.Add(new MilestoneEmbedded
                    {
                        Milestone = e.Name,
                        TargetDate = e.TargetDate
                    });
                    psr.Execute(ProjectStatusReportOperation.Save);
                },
            }.Register();

            new Execute(MilestoneOperation.ClearRoadmapTopic)
            {
                Execute = (e, _) =>
                {
                    e.RoadmapTopic = null;
                    e.Save();
                },
            }.Register();

            new Delete(MilestoneOperation.Delete)
            {
                Delete = (e, _) => 
                { 
                    e.Delete(); 
                },
            }.Register();
        }
    }
}
