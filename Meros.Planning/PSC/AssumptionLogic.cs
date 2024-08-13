using Meros.Project;
using Meros.Project.Customers;
using Meros.Risk;

namespace Meros.Planning.PSC;

public static class AssumptionLogic
{
    [AutoExpressionField]
    public static ProjectRiskEntity? AssumptionRisk(this ProjectAssumptionEntity e) => As.Expression(() =>
        Database.Query<ProjectRiskEntity>().Where(r => r.Mixin<RiskAssumptionMixin>().Assumption.Is(e)).SingleOrDefault());

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(ProjectRiskEntity), typeof(RiskAssumptionMixin));

            sb.Include<ProjectAssumptionEntity>()
                .WithExpressionTo(e => e.AssumptionRisk())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.Number,
                    e.Title,
                    e.Project,
                });

            Schema.Current.EntityEvents<ProjectRiskEntity>().PreUnsafeDelete += query => {
                query.Where(r => r.Mixin<RiskAssumptionMixin>().Assumption != null).Select(r => r.Mixin<RiskAssumptionMixin>().Assumption!.Entity)
                    .UnsafeUpdate(a => a.IsRisk, a => false);
                return null;
            };

            ProjectAssumptionGraph.Register();
        }
    }

    public class ProjectAssumptionGraph : Graph<ProjectAssumptionEntity>
    {
        public static void Register()
        {
            new Execute(ProjectAssumptionOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    if (e.IsNew)
                        e.SetReadonly(w => w.Number, (Database.Query<ProjectAssumptionEntity>().Where(p => p.Project.Is(e.Project)).Max(p => p.Number) ?? 0) + 1 );

                    if (e.IsRisk && e.AssumptionRisk() == null)
                    {
                        e.Save();
                        var customer = e.Project.RetrieveFromCache().Customers().Select(c => c.ToLite()).FirstOrDefault();
                        using (OperationLogic.AllowSave<ProjectRiskEntity>())
                        {
                            var risk = new ProjectRiskEntity
                            {
                                Project = e.Project,
                                Customer = customer,
                                Date = Clock.Now.ToDateOnly(),
                                Title = AssumptionMessage.RiskFromAssumption0.NiceToString(e.ToString()),
                                RiskNumber = (Database.Query<ProjectRiskEntity>().Where(pr => pr.Project.Is(e.Project) && pr.Customer.Is(customer)).Max(pr => pr.RiskNumber) ?? 0) + 1,
                                Status = RiskStatusType.Draft,                                
                            }.SetMixin((RiskAssumptionMixin r) => r.Assumption, e.ToLite()).Save();
                        }
                    }

                    var pd = (Dictionary<string, List<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, List<string>>());
                    pd.Add($"{TypeLogic.GetCleanName(e.GetType())}{e.Project.Id}", ["Null"]);
                },
            }.Register();

            new Delete(ProjectAssumptionOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.Delete();
                    var pd = (Dictionary<string, List<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, List<string>>());
                    pd.Add($"{TypeLogic.GetCleanName(e.GetType())}{e.Project.Id}", ["Null"]);
                },
            }.Register();
        }
    }
}
