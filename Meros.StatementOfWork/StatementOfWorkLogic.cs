using Microsoft.CodeAnalysis.CSharp.Syntax;
using Signum.Files;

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
    public static decimal StaffBasicValue(this StatementOfWorkServiceEntity e) => As.Expression(() => e.Parent.Entity.PerDayPrice * e.RequiredStaff);

    [AutoExpressionField]
    public static decimal StaffMonthlyRate(this StatementOfWorkServiceEntity e) => As.Expression(() => e.StaffBasicValue() * 1.2m);

    [AutoExpressionField]
    public static decimal StaffAnnualValue(this StatementOfWorkServiceEntity e) => As.Expression(() => e.StaffMonthlyRate() * 12);

    [AutoExpressionField]
    public static decimal StaffContractValue(this StatementOfWorkServiceEntity e) => As.Expression(() => e.StaffAnnualValue() * e.Parent.Entity.Duration);

    [AutoExpressionField]
    public static decimal StartingFee(this StatementOfWorkServiceEntity e) => As.Expression(() => e.BasicValue() * 2);

    public static void Start(SchemaBuilder sb, Func<decimal?> getPerDayPriceConfig)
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

            sb.Include<StatementOfWorkServiceEntity>()
                  .WithSave(StatementOfWorkServiceOperation.Save)
                  .WithDelete(StatementOfWorkServiceOperation.Delete)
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

            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.BasicValue(), StatementOfWorkMessage.BasicValue);
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.MonthlyRate(), StatementOfWorkMessage.MonthlyRate);
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.AnnualValue(), StatementOfWorkMessage.AnnualValue);
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.ContractValue(), StatementOfWorkMessage.ContractValue);

            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.StaffBasicValue(), StatementOfWorkMessage.StaffBasicValue);
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.StaffMonthlyRate(), StatementOfWorkMessage.StaffMonthlyRate);
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.StaffAnnualValue(), StatementOfWorkMessage.StaffAnnualValue);
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.StaffContractValue(), StatementOfWorkMessage.StaffContractValue);
            
            QueryLogic.Expressions.Register((StatementOfWorkServiceEntity e) => e.StartingFee(), StatementOfWorkMessage.StartingFee);

            sb.Include<StatementOfWorkServiceTemplateEntity>()
                      .WithQuery(() => e => new
                      {
                          Entity = e,
                          e.Id,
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
                        TargetGroup = sow.TargetGroup,
                        AreaOfApplication = sow.AreaOfApplication,
                        Confidentiality = sow.Confidentiality,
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

                        if (oldName != e.Name)
                        {
                            if (e.TargetGroup != null)
                                e.TargetGroup.Name = e.Name;

                            if (e.AreaOfApplication != null)
                                e.AreaOfApplication.Name = e.Name;

                            if (e.Confidentiality != null)
                                e.Confidentiality.Name = e.Name;
                        }
                    }
                },
            }.Register();

            new Delete(StatementOfWorkOperation.Delete)
            {
                Delete = (e, _) => 
                {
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
                    if(Database.Query<StatementOfWorkServiceEntity>().Any(s => s.ServiceTemplate.Is(e)))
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
