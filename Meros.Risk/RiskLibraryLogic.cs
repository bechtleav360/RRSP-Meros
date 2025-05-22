
using Meros.Project;

namespace Meros.Risk;
public static class RiskLibraryLogic
{

    [AutoExpressionField]
    public static IQueryable<Lite<ProjectEntity>> Projects(this RiskLibraryEntity e) =>
        As.Expression(() => Database.Query<ProjectRiskEntity>().Where(a => a.RiskLibrary.Is(e)).Where(r => r.Project is Lite<ProjectEntity>).Select(a => (Lite<ProjectEntity>)a.Project));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<RiskLibraryEntity>()
                .WithExpressionTo(a => a.Projects())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Title,
                    e.PESTELCategory,
                    e.ImpactOnTime,
                    e.ImpactOnBudget,
                    e.ImpactOnQuality,
                });

            RiskLibraryGraph.Register();
        }
    }

    public class RiskLibraryGraph : Graph<RiskLibraryEntity>
    {
        public static void Register()
        {
            new ConstructFrom<ProjectRiskEntity>(RiskLibraryOperation.CreateRiskLibraryFromProjectRisk)
            {
                Construct = (risk, args) =>
                {
                    return new RiskLibraryEntity
                    {
                        Title = risk.Title,
                        PESTELCategory = risk.PESTELCategory,
                        RiskDescription = risk.RiskDescription,
                        CauseDescription = risk.CauseDescription,
                        ImpactDescription = risk.ImpactDescription,
                        ImpactOnTime = risk.ImpactOnTime,
                        ImpactOnBudget = risk.ImpactOnBudget,
                        ImpactOnQuality = risk.ImpactOnQuality,
                        PreventiveMeasureDescription = risk.Preventive?.MeasureDescription,
                        CorrectiveMeasureDescription = risk.Corrective?.MeasureDescription,
                    };
                }
            }.Register();

            new Execute(RiskLibraryOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                },
            }.Register();

            new Delete(RiskLibraryOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.Delete();
                },
            }.Register();
        }
    }
}

