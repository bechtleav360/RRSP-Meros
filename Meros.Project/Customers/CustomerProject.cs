
namespace Meros.Project.Customers;

[EntityKind(EntityKind.System, EntityData.Master)]
public class CustomerDomainEntity : Entity
{
    public Lite<CustomerEntity> Customer { get; set; }
    
    public Lite<IDomainEntity> Domain { get; set; }
}

