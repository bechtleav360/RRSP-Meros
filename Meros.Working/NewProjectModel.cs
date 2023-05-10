using Agile360.Billing;
using Signum.Authorization;
using Signum.Utilities.Reflection;

namespace Agile360.Working;

public class NewProjectModel : ModelEntity
{  
    [StringLengthValidator(Min = 3, Max = 100)]
    public string ProjectName { get; set; }

    public Lite<UserEntity> ProjectManager { get; set; }

    [StringLengthValidator(Max = 10)]
    public string ProjectPrefix { get; set; } = "TFS";

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> Members { get; set; } = new MList<Lite<UserEntity>>();

    public NewBoardEmbedded? CreateNewBoard { get; set; }

    public NewOrderEmbedded? CreateNewOrderPositions { get; set; }

    public ISO9001SettingsEmbedded? ISO9001Settings { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(CreateNewBoard) && CreateNewBoard == null && CreateNewOrderPositions != null && CreateNewOrderPositions.OrderPositions.Any(a => a.CreateTaskAndRule))
        {
            return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(pi.NiceName(),
                ReflectionTools.GetPropertyInfo((NewOrderPositionEmbedded a) => a.CreateTaskAndRule));
        }

        return base.PropertyValidation(pi);
    }
}

public class NewBoardEmbedded : EmbeddedEntity
{
    [PreserveOrder, NoRepeatValidator, CountIsValidator(ComparisonType.GreaterThan, 0)]
    public MList<NewColumnEmbedded> Columns { get; set; } = new MList<NewColumnEmbedded>();

}

public class NewColumnEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Min = 2, Max = 100)]
    public string Name { get; set; }

    [Unit("days"), Description("Archive (done) tasks older than")]
    public int? ArchiveTasksOlderThan { get; set; }
}

public class NewOrderEmbedded : EmbeddedEntity
{
    public Lite<OrderEntity> Order { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<NewOrderPositionEmbedded> OrderPositions { get; set; } = new MList<NewOrderPositionEmbedded>();
}

public enum NewOrderState
{
    Draft,
    Active,
}


public class NewOrderPositionEmbedded : EmbeddedEntity
{
    [StringLengthValidator(Max = 100)]
    public string Role { get; set; }

    [StringLengthValidator(Max = 100)]
    public string OrderReference { get; set; }

    [Unit("hrs"), NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public decimal? TotalMaxTime { get; set; }

    [DecimalsValidator, Unit("€/hs"), NumberIsValidator(ComparisonType.GreaterThan, 0)]
    public decimal? PricePerHour { get; set; }

    public bool CreateTaskAndRule { get; set; }
}
