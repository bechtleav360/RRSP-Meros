namespace Meros.Project;

public static class AccessTokenLogic
{
    public static HashSet<AccessTokenTypeSymbol> AccessTokenTypes = new HashSet<AccessTokenTypeSymbol>();

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<AccessTokenEntity>()
                .WithSave(AccessTokenOperation.Save)
                .WithDelete(AccessTokenOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.AccessTokenType,
                    e.Project,
                    e.PersonalAccessToken
                });

            SymbolLogic<AccessTokenTypeSymbol>.Start(sb, () => AccessTokenTypes);
        }
    }

    public static void RegisterAccessTokenType(AccessTokenTypeSymbol accessTokenType)
    {
        AccessTokenTypes.Add(accessTokenType);
    }
}
