using Meros.Project.Customers;
using Signum.Word;

namespace Meros.StatementOfWork;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class StatementOfWorkEntity : Entity
{
    public Lite<CustomerEntity> Customer { get; set; }

    [StringLengthValidator(Max = 200)]
    public string Name { get; set; }

    [Unit("Year")]
    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public int Duration { get; set; } = 3;

    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public int NumberOfUsers { get; set; }

    public TextBlockEntity? TargetGroup { get; set; }
    public TextBlockEntity? AreaOfApplication { get; set; }
    public TextBlockEntity? Confidentiality { get; set; }
    public Lite<WordTemplateEntity>? WordTemplate { get; set; }


    [PreserveOrder, NoRepeatValidator, Ignore, QueryableProperty]
    public MList<StatementOfWorkServiceEntity> Services { get; set; } = new MList<StatementOfWorkServiceEntity>();

    [Unit("€")]
    public decimal ContractValue { get; set; }
    
    [NotNullValidator(Disabled =true)]
    public decimal PerDayPrice { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    protected override string? PropertyValidation(PropertyInfo pi)
    {

        if (pi.Name == nameof(TargetGroup))
            return TargetGroup?.Validate(pi.NiceName(), (StatementOfWorkEntity sw) => sw.TargetGroup);

        if (pi.Name == nameof(AreaOfApplication))
            return AreaOfApplication?.Validate(pi.NiceName(), (StatementOfWorkEntity sw) => sw.AreaOfApplication);

        if (pi.Name == nameof(Confidentiality))
            return Confidentiality?.Validate(pi.NiceName(), (StatementOfWorkEntity sw) => sw.Confidentiality);

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class StatementOfWorkOperation
{
    public static readonly ConstructSymbol<StatementOfWorkEntity>.Simple Create;
    public static readonly ConstructSymbol<StatementOfWorkEntity>.From<StatementOfWorkEntity> Clone;
    public static readonly ExecuteSymbol<StatementOfWorkEntity> Save;
    public static readonly DeleteSymbol<StatementOfWorkEntity> Delete;
}

public class StatementOfWorkModel : ModelEntity
{
    [StringLengthValidator(Min = 3, Max = 100)]
    public string Name { get; set; }

    public Lite<CustomerEntity> Customer { get; set; }

    public int NumberOfUsers { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<StatementOfWorkServiceTemplateEntity>> RequiredServices { get; set; } = new MList<Lite<StatementOfWorkServiceTemplateEntity>>();
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class StatementOfWorkServiceEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled =true)]
    public Lite<StatementOfWorkEntity> Parent { get; set; }

    public Lite<StatementOfWorkServiceTemplateEntity> ServiceTemplate { get; set; }

    public TextBlockEntity? InitialSituation { get; set; }
    public TextBlockEntity? ScopeOfService { get; set; }
    public TextBlockEntity? Boundary { get; set; }
    public TextBlockEntity? Contribute { get; set; }
    public TextBlockEntity? Dependencies { get; set; }
    public TextBlockEntity? Assumptions { get; set; }

    [Unit("€")]
    public decimal TicketPrice { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public int NumberOfUsers { get; set; }

    public decimal RequiredStaff { get; set; }

    public int Order { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(InitialSituation))
            return InitialSituation?.Validate(pi.NiceName(), (StatementOfWorkServiceEntity sw) => sw.ServiceTemplate.Entity.InitialSituation);

        if (pi.Name == nameof(ScopeOfService))
            return ScopeOfService?.Validate(pi.NiceName(), (StatementOfWorkServiceEntity sw) => sw.ServiceTemplate.Entity.ScopeOfService);

        if (pi.Name == nameof(Boundary))
            return Boundary?.Validate(pi.NiceName(), (StatementOfWorkServiceEntity sw) => sw.ServiceTemplate.Entity.Boundary);

        if (pi.Name == nameof(Contribute))
            return Contribute?.Validate(pi.NiceName(), (StatementOfWorkServiceEntity sw) => sw.ServiceTemplate.Entity.Contribute);

        if (pi.Name == nameof(Dependencies))
            return Dependencies?.Validate(pi.NiceName(), (StatementOfWorkServiceEntity sw) => sw.ServiceTemplate.Entity.Dependencies);

        if (pi.Name == nameof(Assumptions))
            return Assumptions?.Validate(pi.NiceName(), (StatementOfWorkServiceEntity sw) => sw.ServiceTemplate.Entity.Assumptions);

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class StatementOfWorkServiceOperation
{
    public static readonly ExecuteSymbol<StatementOfWorkServiceEntity> Save;
    public static readonly DeleteSymbol<StatementOfWorkServiceEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class StatementOfWorkServiceTemplateEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public TextBlockEntity? InitialSituation { get; set; }   
    public TextBlockEntity? ScopeOfService { get; set; }
    public TextBlockEntity? Boundary { get; set; }
    public TextBlockEntity? Contribute { get; set; }
    public TextBlockEntity? Dependencies { get; set; }
    public TextBlockEntity? Assumptions { get; set; }

    [Unit("€")]
    public decimal TicketPrice { get; set;}

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(InitialSituation))
            return InitialSituation?.Validate(pi.NiceName(), (StatementOfWorkServiceTemplateEntity sow) => sow.InitialSituation);

        if (pi.Name == nameof(ScopeOfService))
            return ScopeOfService?.Validate(pi.NiceName(), (StatementOfWorkServiceTemplateEntity sow) => sow.ScopeOfService);

        if (pi.Name == nameof(Boundary))
            return Boundary?.Validate(pi.NiceName(), (StatementOfWorkServiceTemplateEntity sow) => sow.Boundary);

        if (pi.Name == nameof(Contribute))
            return Contribute?.Validate(pi.NiceName(), (StatementOfWorkServiceTemplateEntity sow) => sow.Contribute);

        if (pi.Name == nameof(Dependencies))
            return Dependencies?.Validate(pi.NiceName(), (StatementOfWorkServiceTemplateEntity sow) => sow.Dependencies);

        if (pi.Name == nameof(Assumptions))
            return Assumptions?.Validate(pi.NiceName(), (StatementOfWorkServiceTemplateEntity sow) => sow.Assumptions);

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class StatementOfWorkServiceTemplateOperation
{
    public static readonly ExecuteSymbol<StatementOfWorkServiceTemplateEntity> Save;
    public static readonly DeleteSymbol<StatementOfWorkServiceTemplateEntity> Delete;
}

[EntityKind(EntityKind.SharedPart, EntityData.Transactional)]
public class TextBlockEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [ImplementedBy(typeof(StatementOfWorkEntity), typeof(StatementOfWorkServiceTemplateEntity))]
    public Lite<Entity>? Parent { get; set; }

    public PropertyRouteEntity Property { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Text { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    public string? Validate<T>(string niceName, Expression<Func<T, TextBlockEntity?>> property)
        where T: Entity
    {
        var should = PropertyRoute.Construct(property);

        if (should.PropertyString() == Property.Path && should.RootType == this.Property.RootType.ToType())
            return null;

        return "{0} contains a TextBlock for ({1}).{2}".FormatWith(niceName, Property.RootType, Property.Path);
    }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Parent) && Parent != null)
            if (Parent.EntityType != Property.RootType.ToType())
                return "Parent should be a {0}".FormatWith(Property.RootType.ToType());

        return base.PropertyValidation(pi);
    }
}

public enum StatementOfWorkMessage
{
    [Description("Clone of {0}")]
    CloneOf0,
    ThisServiceTemplateIsUsed,
    ThisTemplateIsUsed,
    CloneAndEdit,
    NewStatementOfWorkName,
    ThisTextIsUsedInStatementOfWorksIfYouChangeItWillBeChangedEveryWhere,
    BasicValue,
    MonthlyRate,
    AnnualValue,
    ContractValue,
    StaffContractValue,
    StaffAnnualValue,
    StaffMonthlyRate,
    StaffBasicValue,
    PerDayPriceIsNotConfigured,
    StartingFee,
    ContractStartingFee,
    OriginPrice,
    CustomerMonthlyRate,
    Calculations,
    Texts
}
