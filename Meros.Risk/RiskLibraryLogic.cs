
using Meros.Project;
using Meros.Project.Portfolio;
using Meros.Project.Program;

namespace Meros.Risk;
public static class RiskLibraryLogic
{
    [AutoExpressionField]
    public static IQueryable<Lite<IDomainEntity>> Domains(this RiskLibraryEntity e) =>
        As.Expression(() => Database.Query<RiskEntity>().Where(a => a.RiskLibrary.Is(e)).Select(a => a.Domain));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<RiskLibraryEntity>()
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

        QueryLogic.Expressions.Register((RiskLibraryEntity rl)=> rl.Domains()).ForceImplementations = Implementations.By(typeof(ProjectEntity), typeof(ProgramEntity), typeof(PortfolioEntity));

        RiskLibraryGraph.Register();
    }

    public class RiskLibraryGraph : Graph<RiskLibraryEntity>
    {
        public static void Register()
        {
            new ConstructFrom<RiskEntity>(RiskLibraryOperation.CreateRiskLibraryFromRisk)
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

