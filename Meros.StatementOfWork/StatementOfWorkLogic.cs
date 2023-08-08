namespace Meros.StatementOfWork;

public static class StatementOfWorkLogic
{
    public static void Start(SchemaBuilder sb)
    {        
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<TextBlockEntity>()
                      .WithSave(TextBlockOperation.Save)
                      .WithDelete(TextBlockOperation.Delete)
                      .WithQuery(() => e => new
                      {
                          Entity = e,
                          e.Id,
                          e.Name,
                          e.Parent,
                          e.Property,
                          e.Text
                      });

            sb.Include<ServiceTemplateEntity>()
                      .WithSave(ServiceTemplateOperation.Save)
                      .WithDelete(ServiceTemplateOperation.Delete)
                      .WithQuery(() => e => new
                      {
                          Entity = e,
                          e.Id,
                          e.Name,
                          e.InitialSituation,
                          e.ScopeOfService,
                          e.Boundary,
                          e.Contribute,
                          e.Dependencies,
                          e.Assumptions
                      });

            sb.Include<StatementOfWorkTemplateEntity>()
                      .WithSave(StatementOfWorkTemplateOperation.Save)
                      .WithDelete(StatementOfWorkTemplateOperation.Delete)
                      .WithVirtualMList(t => t.Services, s => s.Parent)
                      .WithQuery(() => e => new
                      {
                          Entity = e,
                          e.Id,
                          e.Name,
                          e.Template,
                      });

            sb.Include<StatementOfWorkEntity>()
                .WithSave(StatementOfWorkOperation.Save)
                .WithDelete(StatementOfWorkOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Customer,
                    e.Duration,
                    e.NumberOfUsers,
                    e.MasterTemplate,
                });
        }
    }
}
