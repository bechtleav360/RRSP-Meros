namespace Meros.Project.Customers;

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class CustomerEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string InternalName { get; set; }

    [UniqueIndex]
    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string? NameForBilling { get; set; }

    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string? FromSystemHouse { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<CustomerGroupEntity> Groups { get; set; } = new MList<CustomerGroupEntity>();

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Groups) && !Validator.InModelBinder && !Groups.Any(a => a.IsDummy))
            return "No Dummy group found";

        return base.PropertyValidation(pi);
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => InternalName);
}

[AutoInit]
public static class CustomerOperation
{
    public static readonly ExecuteSymbol<CustomerEntity> Save;
    public static readonly ExecuteSymbol<CustomerEntity> SetOrderPositionResponsible;
    public static readonly DeleteSymbol<CustomerEntity> Delete;
    public static readonly DeleteSymbol<CustomerEntity> DeleteWithAlternative;
}

[EntityKind(EntityKind.Shared, EntityData.Master)]
public class CustomerGroupEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100), XmlStringValidator]
    public string Name { get; set; }

    public bool IsDummy { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class CustomerGroupOperation
{
    public static readonly ExecuteSymbol<CustomerGroupEntity> Save;
    public static readonly DeleteSymbol<CustomerGroupEntity> Delete;
}
