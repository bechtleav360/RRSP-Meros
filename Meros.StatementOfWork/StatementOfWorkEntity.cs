using Meros.Project.Customers;
using Signum.Word;

namespace Meros.StatementOfWork;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class StatementOfWorkEntity : Entity
{
    public Lite<CustomerEntity> Customer{ get; set; }

    [StringLengthValidator(Max = 200)]
    public string Name { get; set; }

    [Unit("Year")]
    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public int Duration { get; set; } = 3;

    public Lite<StatementOfWorkTemplateEntity> Template { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public int NumberOfUsers { get; set; }

    public TextBlockEntity? TargetGroup { get; set; }
    public TextBlockEntity? AreaOfApplication { get; set; }
    public TextBlockEntity? Confidentiality { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<StatementOfWorkServiceEmbedded> Services { get; set; } = new MList<StatementOfWorkServiceEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    protected override string? PropertyValidation(PropertyInfo pi)
    {

        if (pi.Name == nameof(TargetGroup))
            return TargetGroup?.Validate(pi.NiceName(), (StatementOfWorkTemplateEntity sw) => sw.TargetGroup);

        if (pi.Name == nameof(AreaOfApplication))
            return AreaOfApplication?.Validate(pi.NiceName(), (StatementOfWorkTemplateEntity sw) => sw.AreaOfApplication);

        if (pi.Name == nameof(Confidentiality))
            return Confidentiality?.Validate(pi.NiceName(), (StatementOfWorkTemplateEntity sw) => sw.Confidentiality);

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class StatementOfWorkOperation
{
    public static readonly ConstructSymbol<StatementOfWorkEntity>.From<StatementOfWorkTemplateEntity> NewStatementOfWorkFromTemplate;
    public static readonly ConstructSymbol<StatementOfWorkEntity>.From<StatementOfWorkEntity> Clone;
    public static readonly ExecuteSymbol<StatementOfWorkEntity> Save;
    public static readonly DeleteSymbol<StatementOfWorkEntity> Delete;
}

public class StatementOfWorkServiceEmbedded : EmbeddedEntity
{
    public Lite<StatementOfWorkServiceTemplateEntity> ServiceTemplate { get; set; }

    public TextBlockEntity? InitialSituation { get; set; }
    public TextBlockEntity? ScopeOfService { get; set; }
    public TextBlockEntity? Boundary { get; set; }
    public TextBlockEntity? Contribute { get; set; }
    public TextBlockEntity? Dependencies { get; set; }
    public TextBlockEntity? Assumptions { get; set; }

    [Unit("€")]
    public decimal Price { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public int NumberOfUsers { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(InitialSituation))
            return InitialSituation?.Validate(pi.NiceName(), (StatementOfWorkEntity sw) => sw.Services.Single().ServiceTemplate.Entity.InitialSituation);

        if (pi.Name == nameof(ScopeOfService))
            return ScopeOfService?.Validate(pi.NiceName(), (StatementOfWorkEntity sw) => sw.Services.Single().ServiceTemplate.Entity.ScopeOfService);

        if (pi.Name == nameof(Boundary))
            return Boundary?.Validate(pi.NiceName(), (StatementOfWorkEntity sw) => sw.Services.Single().ServiceTemplate.Entity.Boundary);

        if (pi.Name == nameof(Contribute))
            return Contribute?.Validate(pi.NiceName(), (StatementOfWorkEntity sw) => sw.Services.Single().ServiceTemplate.Entity.Contribute);

        if (pi.Name == nameof(Dependencies))
            return Dependencies?.Validate(pi.NiceName(), (StatementOfWorkEntity sw) => sw.Services.Single().ServiceTemplate.Entity.Dependencies);

        if (pi.Name == nameof(Assumptions))
            return Assumptions?.Validate(pi.NiceName(), (StatementOfWorkEntity sw) => sw.Services.Single().ServiceTemplate.Entity.Assumptions);

        return base.PropertyValidation(pi);
    }
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class StatementOfWorkTemplateEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<WordTemplateEntity> WordTemplate { get; set; }

    public TextBlockEntity? TargetGroup { get; set; }
    public TextBlockEntity? AreaOfApplication { get; set; }
    public TextBlockEntity? Confidentiality { get; set; }

    [PreserveOrder, NoRepeatValidator, Ignore, QueryableProperty, BindParent]
    public MList<StatementOfWorkServiceTemplateEntity> Services { get; set; } = new MList<StatementOfWorkServiceTemplateEntity>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);

    protected override string? PropertyValidation(PropertyInfo pi)
    {

        if (pi.Name == nameof(TargetGroup))
            return TargetGroup?.Validate(pi.NiceName(), (StatementOfWorkTemplateEntity sw) => sw.TargetGroup);

        if (pi.Name == nameof(AreaOfApplication))
            return AreaOfApplication?.Validate(pi.NiceName(), (StatementOfWorkTemplateEntity sw) => sw.AreaOfApplication);

        if (pi.Name == nameof(Confidentiality))
            return Confidentiality?.Validate(pi.NiceName(), (StatementOfWorkTemplateEntity sw) => sw.Confidentiality);

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class StatementOfWorkTemplateOperation
{
    public static readonly ExecuteSymbol<StatementOfWorkTemplateEntity> Save;
    public static readonly DeleteSymbol<StatementOfWorkTemplateEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class StatementOfWorkServiceTemplateEntity : Entity, ICanBeOrdered
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [NotNullValidator(Disabled = true)] 
    public Lite<StatementOfWorkTemplateEntity> Parent { get; set; }
    
    public int Order { get; set; }

    public TextBlockEntity? InitialSituation { get; set; }   
    public TextBlockEntity? ScopeOfService { get; set; }
    public TextBlockEntity? Boundary { get; set; }
    public TextBlockEntity? Contribute { get; set; }
    public TextBlockEntity? Dependencies { get; set; }
    public TextBlockEntity? Assumptions { get; set; }

    [Unit("€")]
    public decimal Price { get; set;}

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

    [ImplementedBy(typeof(StatementOfWorkTemplateEntity), typeof(StatementOfWorkServiceTemplateEntity))]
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
    ThisTextIsUsedInStatementOfWorksIfYouChangeItWillBeChangedEveryWhere
}
