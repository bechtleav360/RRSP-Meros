using Meros.Project;
using Meros.Project.Customers;
using Meros.Risk;

namespace Meros.Planning.PSC;

public static class AssumptionLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectAssumptionEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.Number,
                    e.Title,
                    e.Project,
                });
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

                    if (e.IsRisk && e.Risk == null)
                    {
                        var customer = e.Project.RetrieveFromCache().Customers().Select(c => c.ToLite()).FirstOrDefault();
                        using (OperationLogic.AllowSave<ProjectRiskEntity>())
                        {

                            var risk = new ProjectRiskEntity
                            {
                                Project = e.Project,
                                Customer = customer,
                                Date = Clock.Now.ToDateOnly(),
                                Title = $"Risk from assumption: {e}",
                                RiskNumber = (Database.Query<ProjectRiskEntity>().Where(pr => pr.Project.Is(e.Project) && pr.Customer.Is(customer)).Max(pr => pr.RiskNumber) ?? 0) + 1,
                                Status = RiskStatusType.Draft,
                            }.Save();
                            e.Risk = risk.ToLite();
                            e.Save();
                        }
                    }

                    if (!e.IsRisk && e.Risk != null)
                    {
                        e.Risk = null;
                        e.Save();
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
