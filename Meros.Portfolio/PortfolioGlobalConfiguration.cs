namespace Meros.Portfolio;


public static class PortfolioGlobalConfigurationLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<PortfolioGlobalConfigurationEntity>()
                .WithSave(PortfolioGlobalConfigurationOperation.Save)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                });
        }
    }
}
