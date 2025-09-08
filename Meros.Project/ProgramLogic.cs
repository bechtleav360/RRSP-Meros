using System.Collections.Frozen;

namespace Meros.Project;

public static class ProgramLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProgramEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Portfolio
                });

            ProgramGraph.Register();
            ProgramCache = sb.GlobalLazy(() => Database.Query<ProgramEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(ProgramEntity)));
        }
    }

    static ResetLazy<FrozenDictionary<Lite<ProgramEntity>, ProgramEntity>> ProgramCache = null!;
    public static ProgramEntity RetrieveFromCache(this Lite<ProgramEntity> program)
    {
        return ProgramCache.Value.GetOrThrow(program);
    }

    public static IDomainEntity RetrieveFromCache(this Lite<IDomainEntity> domain)
    {
        if (domain is Lite<ProjectEntity> proj)
            return proj.RetrieveFromCache();
        if (domain is Lite<ProgramEntity> prog)
            return prog.RetrieveFromCache();
        if (domain is Lite<PortfolioEntity> port)
            return port.RetrieveFromCache();
        throw new NotImplementedException("");
    }
}

public class ProgramGraph : Graph<ProgramEntity>
{
    public static void Register()
    {
        new Execute(ProgramOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => 
            { 
            },
        }.Register();

        new Delete(ProgramOperation.Delete)
        {
            Delete = (e, _) => 
            { 
                e.Delete(); 
            },
        }.Register();
    }
}
