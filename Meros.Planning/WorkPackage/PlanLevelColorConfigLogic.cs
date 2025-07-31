namespace Meros.Planning.WorkPackage;

public static class PlanLevelColorConfigLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<PlanLevelColorConfigEntity>()
                .WithSave(PlanLevelColorConfigOperation.Save)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Level
                });

            Schema.Current.SchemaCompleted += () =>
            {
                if (!Administrator.ExistsTable<PlanLevelColorConfigEntity>())
                    return;

                foreach (PlanLevel level in Enum.GetValues(typeof(PlanLevel)))
                {
                    if (!Database.Query<PlanLevelColorConfigEntity>().Any(a => a.Level == level))
                    {
                        using (OperationLogic.AllowSave<PlanLevelColorConfigEntity>())
                            new PlanLevelColorConfigEntity
                            {
                                Level = level,
                                ColorHex = GetDefaultColor(level)
                            }.Save();
                    }
                }
            };
        }
    }

    private static string GetDefaultColor(PlanLevel level) => level switch
    {
        PlanLevel.SuperPortfolio => "#1F77B4",
        PlanLevel.Portfolio => "#17BECF",
        PlanLevel.Program => "#2CA02C",
        PlanLevel.Project => "#98DF8A",
        PlanLevel.Epic => "#FF7F0E",
        PlanLevel.UseCase => "#FFBB78",
        PlanLevel.Task => "#9467BD",
        PlanLevel.SubTask => "#C5B0D5",
        _ => "#CCCCCC"
    };
}
