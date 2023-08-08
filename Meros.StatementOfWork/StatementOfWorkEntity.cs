using Meros.Project.Customers;
using Signum.Word;

namespace Meros.StatementOfWork;

[Description("Statement of work")]
[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class StatementOfWorkEntity : Entity
{
    public Lite<CustomerEntity> Customer{ get; set; }

    [StringLengthValidator(Max = 200)]
    public string Name { get; set; }

    [Unit("Year")]
    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public int Duration { get; set; } = 3;

    public Lite<StatementOfWorkTemplateEntity> MasterTemplate { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public int NumberOfUsers { get; set; }

    public TextBlockEntity? TargetGroup { get; set; }
    public TextBlockEntity? AreaOfApplication { get; set; }
    public TextBlockEntity? Confidentiality { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SOWServiceEmbedded> Services { get; set; } = new MList<SOWServiceEmbedded>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class StatementOfWorkOperation
{
    public static readonly ExecuteSymbol<StatementOfWorkEntity> Save;
    public static readonly DeleteSymbol<StatementOfWorkEntity> Delete;
}

public class SOWServiceEmbedded : EmbeddedEntity
{
    public Lite<ServiceTemplateEntity> ServiceTemplate { get; set; }

    public TextBlockEntity InitialSituation { get; set; }
    public TextBlockEntity ScopeOfService { get; set; }
    public TextBlockEntity Boundary { get; set; }
    public TextBlockEntity Contribute { get; set; }
    public TextBlockEntity Dependencies { get; set; }
    public TextBlockEntity Assumptions { get; set; }

    [Unit("€")]
    public decimal Price { get; set; }

    [NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public int NumberOfUsers { get; set; }
}

[Description("Statement of work template")]
[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class StatementOfWorkTemplateEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    public Lite<WordTemplateEntity> Template { get; set; }

    public TextBlockEntity? TargetGroup { get; set; }
    public TextBlockEntity? AreaOfApplication { get; set; }
    public TextBlockEntity? Confidentiality { get; set; }

    [PreserveOrder, NoRepeatValidator, Ignore, QueryableProperty, BindParent]
    public MList<ServiceTemplateEntity> Services { get; set; } = new MList<ServiceTemplateEntity>();

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class StatementOfWorkTemplateOperation
{
    public static readonly ExecuteSymbol<StatementOfWorkTemplateEntity> Save;
    public static readonly DeleteSymbol<StatementOfWorkTemplateEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ServiceTemplateEntity : Entity, ICanBeOrdered
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [NotNullValidator(Disabled = true)] 
    public Lite<StatementOfWorkTemplateEntity> Parent { get; set; }
    
    public int Order { get; set; }

    public TextBlockEntity InitialSituation { get; set; }   
    public TextBlockEntity ScopeOfService { get; set; }
    public TextBlockEntity Boundary { get; set; }
    public TextBlockEntity Contribute { get; set; }
    public TextBlockEntity Dependencies { get; set; }
    public TextBlockEntity Assumptions { get; set; }

    [Unit("€")]
    public decimal Price { get; set;}

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ServiceTemplateOperation
{
    public static readonly ExecuteSymbol<ServiceTemplateEntity> Save;
    public static readonly DeleteSymbol<ServiceTemplateEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class TextBlockEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [ImplementedBy(typeof(StatementOfWorkTemplateEntity), typeof(ServiceTemplateEntity))]
    public Lite<Entity> Parent { get; set; }

    public Lite<PropertyRouteEntity> Property { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Text { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class TextBlockOperation
{
    public static readonly ExecuteSymbol<TextBlockEntity> Save;
    public static readonly DeleteSymbol<TextBlockEntity> Delete;
}
