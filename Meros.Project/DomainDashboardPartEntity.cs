namespace Meros.Project;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class DomainDashboardPartEntity : Entity
{


}

[AutoInit]
public static class ProjectPartOperation
{
    public static readonly ExecuteSymbol<DomainDashboardPartEntity> Save;
    public static readonly DeleteSymbol<DomainDashboardPartEntity> Delete;
}
