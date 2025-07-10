using Signum.Authorization;

namespace Meros.Portfolio;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PortfolioDirectingGroupEntity : Entity
{
    [UniqueIndex]
    public bool Unique { get; private set; } = true;

    [PreserveOrder, NoRepeatValidator]
    public MList<PortfolioDirectingGroupMemberEmbedded> Members { get; set; } = [];    
}

public class PortfolioDirectingGroupMemberEmbedded : EmbeddedEntity
{
    [UniqueIndex]
    public Lite<UserEntity> Member { get; set; }

    public bool IsChair { get; set; }
}

[AutoInit]
public static class PortfolioDirectingGroupOperation
{
    public static readonly ExecuteSymbol<PortfolioDirectingGroupEntity> Save;
}
