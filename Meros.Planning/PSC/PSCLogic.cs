namespace Meros.Planning.PSC;

public static class PSCLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectGoalEntity>()
                .WithVirtualMList(e => e.KeyResults, kr => kr.Goal)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.GoalId,
                    e.Title
                });
            ProjectGoalGraph.Register();

            sb.Include<GoalKeyResultEntity>()
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Goal,
                      e.Name
                  });
            GoalKeyResultGraph.Register();
        }
    }


    public class ProjectGoalGraph : Graph<ProjectGoalEntity>
    {
        public static void Register()
        {
            new Execute(ProjectGoalOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    using (OperationLogic.AllowSave<GoalKeyResultEntity>())
                        e.Save();
                },
            }.Register();

            new Delete(ProjectGoalOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }


    public class GoalKeyResultGraph : Graph<GoalKeyResultEntity>
    {
        public static void Register()
        {
            new Execute(GoalKeyResultOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Delete(GoalKeyResultOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}
