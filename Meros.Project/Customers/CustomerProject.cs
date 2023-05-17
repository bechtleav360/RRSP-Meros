
namespace Meros.Project.Customers;

[EntityKind(EntityKind.System, EntityData.Transactional)]
public class CustomerProjectEntity : Entity
{
    public Lite<CustomerEntity> Customer { get; set; }
    
    public Lite<ProjectEntity> Project { get; set; }
}

