namespace Meros.StatementOfWork;

public static class StatementOfWorkLogic
{
    public static void Start(SchemaBuilder sb)
    {        
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<StatementOfWorkEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Customer,
                    e.Duration,
                    e.NumberOfUsers,
                    e.Template,
                });

            StatementOfWorkGraph.Register();

            sb.Include<StatementOfWorkTemplateEntity>()
                .WithVirtualMList(t => t.Services, s => s.Parent, 
                    onSave: (s, t) => s.Execute(StatementOfWorkServiceTemplateOperation.Save),
                    onRemove: (s, t) => s.Delete(StatementOfWorkServiceTemplateOperation.Delete))
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.WordTemplate,
                });
            StatementOfWorkTemplateGraph.Register();

            sb.Include<StatementOfWorkServiceTemplateEntity>()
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

            StatementOfWorkServiceTemplateGraph.Register();

            sb.Include<TextBlockEntity>()
                      .WithQuery(() => e => new
                      {
                          Entity = e,
                          e.Id,
                          e.Name,
                          e.Parent,
                          e.Property,
                          e.Text
                      });
        }
    }

    public class StatementOfWorkGraph : Graph<StatementOfWorkEntity>
    {
        public static void Register()
        {
            new ConstructFrom<StatementOfWorkTemplateEntity>(StatementOfWorkOperation.NewStatementOfWorkFromTemplate)
            {
                Construct = (template, args) =>
                {
                    var name = args.GetArg<string>();

                    return new StatementOfWorkEntity
                    {
                        Template = template.ToLite(),
                        Name = name,
                        TargetGroup = template.TargetGroup,
                        AreaOfApplication = template.AreaOfApplication,
                        Confidentiality = template.Confidentiality,
                        Services = template.Services.Select(s => new StatementOfWorkServiceEmbedded
                        {
                            ServiceTemplate = s.ToLite(),
                            InitialSituation = s.InitialSituation,
                            ScopeOfService = s.ScopeOfService,
                            Boundary = s.Boundary,
                            Contribute = s.Contribute,
                            Dependencies = s.Dependencies,
                            Assumptions = s.Assumptions
                        }).ToMList(),
                    };
                }
            }.Register();

            new ConstructFrom<StatementOfWorkEntity>(StatementOfWorkOperation.Clone)
            {
                Construct = (sow, args) =>
                {
                    return new StatementOfWorkEntity
                    {
                        Customer = sow.Customer,
                        Name = StatementOfWorkMessage.CloneOf0.NiceToString(sow.Name),
                        NumberOfUsers = sow.NumberOfUsers,
                        Duration = sow.Duration,
                        Template = sow.Template,
                        TargetGroup = sow.TargetGroup,
                        AreaOfApplication = sow.AreaOfApplication,
                        Confidentiality = sow.Confidentiality,
                        Services = sow.Services.Select(s => new StatementOfWorkServiceEmbedded
                        {
                            ServiceTemplate = s.ServiceTemplate,
                            InitialSituation = s.InitialSituation,
                            ScopeOfService = s.ScopeOfService,
                            Boundary = s.Boundary,
                            Contribute = s.Contribute,
                            NumberOfUsers = s.NumberOfUsers,
                            Dependencies = s.Dependencies,
                            Assumptions = s.Assumptions
                        }).ToMList(),
                    };
                }
            }.Register();

            new Execute(StatementOfWorkOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Delete(StatementOfWorkOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }


    public class StatementOfWorkTemplateGraph : Graph<StatementOfWorkTemplateEntity>
    {
        public static void Register()
        {

            new Execute(StatementOfWorkTemplateOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                { 
                    if(e.IsNew)
                    {
                        e.Save();
                        if (e.TargetGroup != null)
                            e.TargetGroup.Parent = e.ToLite();

                        if (e.AreaOfApplication != null)
                            e.AreaOfApplication.Parent = e.ToLite();

                        if (e.Confidentiality != null)
                            e.Confidentiality.Parent = e.ToLite();
                    }
                    else
                    {
                        var oldName = e.InDB(s => s.Name);

                        if(oldName != e.Name)
                        {
                            if(e.TargetGroup != null)
                                e.TargetGroup.Name = e.Name;

                            if (e.AreaOfApplication != null)
                                e.AreaOfApplication.Name = e.Name;

                            if (e.Confidentiality != null)
                                e.Confidentiality.Name = e.Name;
                        }
                    }
                },
            }.Register();

            new Delete(StatementOfWorkTemplateOperation.Delete)
            {
                Delete = (e, _) => 
                {
                    if (Database.Query<StatementOfWorkEntity>().Any(sow => sow.Template.Is(e)))
                        throw new InvalidOperationException(StatementOfWorkMessage.ThisTemplateIsUsed.NiceToString());

                    var textBlocks = Database.Query<TextBlockEntity>().Where(t => t.Parent.Is(e)).ToList();
                    Database.Query<TextBlockEntity>().Where(t => t.Parent.Is(e)).UnsafeUpdate(t => t.Parent, t => null!);
                    e.Delete();
                    Database.Query<TextBlockEntity>().Where(t => textBlocks.Contains(t)).UnsafeDelete();
                },
            }.Register();
        }
    }

    public class StatementOfWorkServiceTemplateGraph : Graph<StatementOfWorkServiceTemplateEntity>
    {
        public static void Register()
        {
            new Execute(StatementOfWorkServiceTemplateOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                { 
                    if(e.IsNew)
                    {
                        e.Save();                        
                        
                        if(e.InitialSituation != null)
                            e.InitialSituation.Parent = e.ToLite();

                        if (e.ScopeOfService != null)
                            e.ScopeOfService.Parent = e.ToLite();

                        if (e.Contribute != null)
                            e.Contribute.Parent = e.ToLite();

                        if (e.Boundary != null)
                            e.Boundary.Parent = e.ToLite();

                        if (e.Assumptions != null)
                            e.Assumptions.Parent = e.ToLite();
                    
                        if (e.Dependencies != null)
                            e.Dependencies.Parent = e.ToLite();
                    }
                    else
                    {
                        var oldName = e.InDB(s => s.Name);
                        if(oldName != e.Name)
                        {
                            if (e.InitialSituation != null)
                                e.InitialSituation.Name = e.Name;

                            if (e.ScopeOfService != null)
                                e.ScopeOfService.Name = e.Name;

                            if (e.Contribute != null)
                                e.Contribute.Name = e.Name;

                            if (e.Boundary != null)
                                e.Boundary.Name = e.Name;

                            if (e.Assumptions != null)
                                e.Assumptions.Name = e.Name;

                            if (e.Dependencies != null)
                                e.Dependencies.Name = e.Name;
                        }
                    }
                },
            }.Register();

            new Delete(StatementOfWorkServiceTemplateOperation.Delete)
            {
                Delete = (e, _) => 
                { 
                    if(Database.Query<StatementOfWorkEntity>().Any(sow => sow.Services.Any(s => s.ServiceTemplate.Is(e))))
                        throw new InvalidOperationException(StatementOfWorkMessage.ThisServiceTemplateIsUsed.NiceToString());
                    
                    var textBlocks = Database.Query<TextBlockEntity>().Where(t => t.Parent.Is(e)).ToList();
                    Database.Query<TextBlockEntity>().Where(t => t.Parent.Is(e)).UnsafeUpdate(t => t.Parent, t => null!);
                    e.Delete();
                    Database.Query<TextBlockEntity>().Where(t => textBlocks.Contains(t)).UnsafeDelete();
                },
            }.Register();
        }
    }

}
