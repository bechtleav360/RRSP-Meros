using DocumentFormat.OpenXml;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using Signum.Files;
using Signum.Word;

namespace Meros.StatementOfWork;

public static class StatementOfWorkLogic
{
    static Func<decimal?> getPerDayPrice = null!;
    public static decimal? PerDayPrice
    {
        get { return getPerDayPrice(); }
    }

    [AutoExpressionField]
    public static decimal BasicValue(this StatementOfWorkServiceEntity e) => As.Expression(() => e.TicketPrice * e.NumberOfUsers);

    [AutoExpressionField]
    public static decimal MonthlyRate(this StatementOfWorkServiceEntity e) => As.Expression(() => e.BasicValue() * 1.2m);

    [AutoExpressionField]
    public static decimal AnnualValue(this StatementOfWorkServiceEntity e) => As.Expression(() => e.MonthlyRate() * 12);

    [AutoExpressionField]
    public static decimal ContractValue(this StatementOfWorkServiceEntity e) => As.Expression(() => e.AnnualValue() * e.Parent.Entity.Duration);

    [AutoExpressionField]
    public static decimal StaffBasicValue(this StatementOfWorkServiceEntity e) => As.Expression(() => e.Parent.Entity.PerDayPrice!.Value * e.RequiredStaff);

    [AutoExpressionField]
    public static decimal StaffMonthlyRate(this StatementOfWorkServiceEntity e) => As.Expression(() => e.StaffBasicValue() * 1.2m);

    [AutoExpressionField]
    public static decimal StaffAnnualValue(this StatementOfWorkServiceEntity e) => As.Expression(() => e.StaffMonthlyRate() * 12);

    [AutoExpressionField]
    public static decimal StaffContractValue(this StatementOfWorkServiceEntity e) => As.Expression(() => e.StaffAnnualValue() * e.Parent.Entity.Duration);

    [AutoExpressionField]
    public static decimal StartingFee(this StatementOfWorkServiceEntity e) => As.Expression(() => e.BasicValue() * 2);

    [AutoExpressionField]
    public static decimal StartingFee(this StatementOfWorkEntity e) => As.Expression(() => e.Services.Sum(s => s.StartingFee()));

    [AutoExpressionField]
    public static decimal MonthlyRate(this StatementOfWorkEntity e) => As.Expression(() => e.Services.Sum(s => s.MonthlyRate()));

    [AutoExpressionField]
    public static IQueryable<TextBlockEntity> TextBlocks(this StatementOfWorkServiceTemplateEntity e) =>
        As.Expression(() => Database.Query<TextBlockEntity>().Where(a => a.Origin.Is(e)));

    [AutoExpressionField]
    public static IQueryable<TextBlockEntity> TextBlocks(this StatementOfWorkServiceEntity e) =>
        As.Expression(() => Database.Query<TextBlockEntity>().Where(a => a.Origin.Is(e)));

    public static void Start(SchemaBuilder sb, Func<decimal?> getPerDayPriceConfig, IFileTypeAlgorithm sowReportFileFolder)
    {        
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            getPerDayPrice = getPerDayPriceConfig;

            sb.Include<StatementOfWorkEntity>()
                .WithVirtualMList(e => e.Services, s => s.Parent, 
                    onSave: (s, t) => s.Execute(StatementOfWorkServiceOperation.Save),
                    onRemove: (s, t) => s.Delete(StatementOfWorkServiceOperation.Delete))
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Customer,
                    e.Duration,
                    e.NumberOfUsers,
                    e.WordTemplate,
                });

            StatementOfWorkGraph.Register();

            QueryLogic.Expressions.Register((StatementOfWorkEntity e) => e.StartingFee(), StatementOfWorkMessage.StartingFee).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; }); 
            QueryLogic.Expressions.Register((StatementOfWorkEntity e) => e.MonthlyRate(), StatementOfWorkMessage.MonthlyRate).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; }); 

            sb.Include<StatementOfWorkServiceEntity>()
                .WithExpressionTo(e => e.TextBlocks())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.ServiceTemplate,
                    e.TicketPrice,
                    e.NumberOfUsers,
                    e.RequiredStaff,
                    e.Parent
                });

            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.BasicValue(), StatementOfWorkMessage.BasicValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; }); 
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.MonthlyRate(), StatementOfWorkMessage.MonthlyRate).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.AnnualValue(), StatementOfWorkMessage.AnnualValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; }); 
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.ContractValue(), StatementOfWorkMessage.ContractValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; }); 

            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.StaffBasicValue(), StatementOfWorkMessage.StaffBasicValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; }); 
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.StaffMonthlyRate(), StatementOfWorkMessage.StaffMonthlyRate).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; }); 
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.StaffAnnualValue(), StatementOfWorkMessage.StaffAnnualValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; }); 
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.StaffContractValue(), StatementOfWorkMessage.StaffContractValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; }); 
            
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.StartingFee(), StatementOfWorkMessage.StartingFee).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; }); 
            
            StatementOfWorkServiceGraph.Register();

            sb.Include<StatementOfWorkServiceTemplateEntity>()
                .WithExpressionTo(e => e.TextBlocks())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Code,
                    e.Name,                    
                    e.TicketPrice,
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
                    e.Origin,
                    e.Property,
                    e.Text
                });

            WordModelLogic.RegisterWordModel<StatementOfWorkWordModel>(null);
            FileTypeLogic.Register(StatementOfWorkFileType.ReportFile, sowReportFileFolder);
        }
    }

    public class StatementOfWorkGraph : Graph<StatementOfWorkEntity>
    {
        public static void Register()
        {
            new Construct(StatementOfWorkOperation.Create)
            {
                Construct = (args) =>
                {
                    if (PerDayPrice == null)
                        throw new ApplicationException(StatementOfWorkMessage.PerDayPriceIsNotConfigured.NiceToString());

                    var model = args.GetArg<StatementOfWorkModel>();
                    return new StatementOfWorkEntity
                    {
                        Name = model.Name,
                        Customer = model.Customer,
                        NumberOfUsers = model.NumberOfUsers,
                        PerDayPrice = PerDayPrice.Value,
                        Services = model.RequiredServices.Select(s => {
                            var service = s.Retrieve();
                            return new StatementOfWorkServiceEntity
                            {
                                ServiceTemplate = s,
                                TicketPrice = service.TicketPrice,
                                NumberOfUsers = model.NumberOfUsers,
                                InitialSituation = service.InitialSituation,
                                ScopeOfService = service.ScopeOfService,
                                Assumptions = service.Assumptions,
                                Boundary = service.Boundary,
                                Contribute = service.Contribute,
                                Dependencies = service.Dependencies,
                            };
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
                        ContractValue = sow.ContractValue,
                        PerDayPrice = sow.PerDayPrice,
                        WordTemplate = sow.WordTemplate,
                        Services = sow.Services.Select(s => new StatementOfWorkServiceEntity
                        {
                            ServiceTemplate = s.ServiceTemplate,
                            NumberOfUsers = s.NumberOfUsers,
                            TicketPrice = s.TicketPrice,
                            RequiredStaff = s.RequiredStaff,
                            InitialSituation = s.InitialSituation,
                            ScopeOfService = s.ScopeOfService,
                            Boundary = s.Boundary,
                            Contribute = s.Contribute,
                            Dependencies = s.Dependencies,
                            Assumptions = s.Assumptions,
                        }).ToMList(),
                    };
                }
            }.Register();

            new Execute(StatementOfWorkOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    if (e.IsNew)
                    {
                        e.Save();
                        
                    }
                    else
                    {
                        var oldName = e.InDB(s => s.Name);

                        if (oldName != e.Name)
                        {
                            Database.Query<TextBlockEntity>().Where(t => (t.Origin is Lite<StatementOfWorkServiceEntity>) && ((Lite<StatementOfWorkServiceEntity>)t.Origin).Entity.Parent.Is(e))
                             .UnsafeUpdate(t => t.Name, t => e.Name);
                        }
                    }
                },
            }.Register();

            new Execute(StatementOfWorkOperation.Generate)
            {
                CanExecute = sow => sow.WordTemplate == null ? ValidationMessage._0IsEmpty.NiceToString(ModifiableEntity.NicePropertyName((StatementOfWorkEntity e) => e.WordTemplate)) : null,

                Execute = (sow, _) =>
                {
                    var file = sow.WordTemplate!.CreateReportFileContent(sow);
                    sow.GeneratedFile = new FilePathEmbedded(StatementOfWorkFileType.ReportFile, file.FileName, file.Bytes);
                    sow.Save();
                },
            }.Register();

            new Delete(StatementOfWorkOperation.Delete)
            {
                Delete = (e, _) => 
                {
                    e.Delete();
                },
            }.Register();
        }
    }

    public class StatementOfWorkServiceGraph : Graph<StatementOfWorkServiceEntity>
    {
        public static void Register()
        {
            new Execute(StatementOfWorkServiceOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    if (!e.IsNew)
                    {
                        var oldInitial = e.InDB(s => s.InitialSituation);
                        var oldScope = e.InDB(s => s.ScopeOfService);
                        var oldBoundary = e.InDB(s => s.Boundary);
                        var oldContribute = e.InDB(s => s.Contribute);
                        var oldDependency = e.InDB(s => s.Dependencies);
                        var oldAssumptions = e.InDB(s => s.Assumptions);
                        e.Save();

                        if (oldInitial != null && oldInitial.Origin.Is(e) && !oldInitial.Is(e.InitialSituation))
                            oldInitial.Delete();

                        if (oldScope != null && oldScope.Origin.Is(e) && !oldScope.Is(e.ScopeOfService))
                            oldScope.Delete();

                        if (oldBoundary != null && oldBoundary.Origin.Is(e) && !oldBoundary.Is(e.Boundary))
                            oldBoundary.Delete();

                        if (oldContribute != null && oldContribute.Origin.Is(e) && !oldContribute.Is(e.Contribute))
                            oldContribute.Delete();

                        if (oldDependency != null && oldDependency.Origin.Is(e) && !oldDependency.Is(e.Dependencies))
                            oldDependency.Delete();

                        if (oldAssumptions != null && oldAssumptions.Origin.Is(e) && !oldAssumptions.Is(e.Assumptions))
                            oldAssumptions.Delete();
                    }
                },
            }.Register();

            new Delete(StatementOfWorkServiceOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    var textBlocks = e.TextBlocks().ToList();
                    e.TextBlocks().UnsafeUpdate(t => t.Origin, t => null!);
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
                    if(!e.IsNew)
                    {
                        var oldName = e.InDB(s => s.Name);
                        if(oldName != e.Name)
                        {
                            e.TextBlocks().UnsafeUpdate(t => t.Name, t => e.Name);
                        }
                    }
                },
            }.Register();

            new Delete(StatementOfWorkServiceTemplateOperation.Delete)
            {
                Delete = (e, _) => 
                { 
                    if(Database.Query<StatementOfWorkServiceEntity>().Any(s => s.ServiceTemplate.Is(e)))
                        throw new InvalidOperationException(StatementOfWorkMessage.ThisServiceTemplateIsUsed.NiceToString());
                    
                    var textBlocks = e.TextBlocks().ToList();
                    e.TextBlocks().UnsafeUpdate(t => t.Origin, t => null!);
                    e.Delete();
                    Database.Query<TextBlockEntity>().Where(t => textBlocks.Contains(t)).UnsafeDelete();
                },
            }.Register();
        }
    }
}

public class StatementOfWorkWordModel : WordModel<StatementOfWorkEntity>
{
    public StatementOfWorkWordModel(StatementOfWorkEntity e) : base(e)
    {
    }

    public static IEnumerable<OpenXmlElement> HtmlToWord(string html, WordTemplateParameters p)
    {
        return HtmlToWordConverter.HtmlToWord(html, p);
    }
}
