using Agile360.Working;

namespace Agile360.Billing;

[EntityKind(EntityKind.System, EntityData.Transactional)]
public class CustomerProjectEntity : Entity
{
    public Lite<CustomerEntity> Customer { get; set; }
    
    public Lite<ProjectEntity> Project { get; set; }
}

