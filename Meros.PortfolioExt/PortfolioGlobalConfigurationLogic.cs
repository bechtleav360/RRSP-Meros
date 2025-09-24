namespace Meros.PortfolioExt;


public static class PortfolioGlobalConfigurationLogic
{
    public static ResetLazy<PortfolioGlobalConfigurationEntity> ConfigurationLazy = null!;

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<PortfolioGlobalConfigurationEntity>()
                .WithSave(PortfolioGlobalConfigurationOperation.Save)
                .WithVirtualMList(a => a.EvaluationDimensions, a => a.GlobalConfiguration, onRemove: (a, g) => { a.GlobalConfiguration = null; a.Save(); })
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                });

            sb.Include<PortfolioEvaluationDimensionEntity>()
                .WithVirtualMList(a => a.EvaluationCriterias, a => a.Dimension, onRemove: (a, g) => { a.Dimension = null; a.Save(); })
                .WithQuery(() => e => new
                    {
                        Entity = e,
                        e.Id,
                        e.Name
                    });

            ConfigurationLazy = sb.GlobalLazy(() => Database.Query<PortfolioGlobalConfigurationEntity>().SingleEx(), new InvalidateWith(typeof(PortfolioGlobalConfigurationEntity)));
        }
    }
}
