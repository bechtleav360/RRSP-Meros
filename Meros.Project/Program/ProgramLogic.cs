using Meros.Project.Portfolio;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Dashboard;
using System.Collections.Frozen;
using Signum.Alerts;

namespace Meros.Project.Program;

public static class ProgramLogic
{
    static Func<Lite<DashboardEntity>?> getDefaultDashboard = null!;
    public static Lite<DashboardEntity>? ConfiguredDefaultDashboard
    {
        get { return getDefaultDashboard(); }
    }

    [AutoExpressionField]
    public static IQueryable<ProgramEntity> ActivePrograms(this UserEntity e) =>
        As.Expression(() => e.Domains().Where(d => d is ProgramEntity && d.State == DomainState.Active).Select(d => (ProgramEntity)d));

    [AutoExpressionField]
    public static Lite<DashboardEntity>? Dashboard(this ProgramEntity entity) =>
        As.Expression(() => entity.DefaultDashboard != null ? entity.DefaultDashboard : ConfiguredDefaultDashboard);

    public static void Start(SchemaBuilder sb, Func<Lite<DashboardEntity>?> getDefaultDashboardConfig)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        getDefaultDashboard = getDefaultDashboardConfig;

        sb.Include<ProgramEntity>()
            .WithExpressionTo(p => p.Projects())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.Portfolio
            });

        ProgramGraph.Register();
        QueryLogic.Expressions.Register((UserEntity u) => u.ActivePrograms(), ProgramMessage.ActivePrograms);
        QueryLogic.Expressions.Register((ProgramEntity p) => p.Dashboard()).ForceImplementations = Implementations.By(typeof(DashboardEntity));

        ProgramCache = sb.GlobalLazy(() => Database.Query<ProgramEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(ProgramEntity)));
        ProjectLogic.RegisterRetrieveFromCache((Lite<ProgramEntity> p) => p.RetrieveFromCache());

        DomainRoleLogic.RegisterModuleName(typeof(ProgramLogic), () => typeof(ProgramEntity).NicePluralName());
        DomainRoleLogic.RegisterDomain<ProgramEntity>(p => p.ToLite(), compile: true, overridePr: PropertyRoute.Root(typeof(ProgramEntity)));
        DomainRoleLogic.RegisterDomainByAutoParents<ProgramEntity>(prg => prg.ToLite(), compile: true);
    }

    static ResetLazy<FrozenDictionary<Lite<ProgramEntity>, ProgramEntity>> ProgramCache = null!;
    public static ProgramEntity RetrieveFromCache(this Lite<ProgramEntity> program)
    {
        return ProgramCache.Value.GetOrThrow(program);
    }

}

public class ProgramGraph : Graph<ProgramEntity, DomainState>
{
    public static void Register()
    {
        GetState = e => e.State;

        new Execute(ProgramOperation.Save)
        {
            FromStates = { DomainState.Active },
            ToStates = { DomainState.Active },
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) =>
            {
                if (e.IsNew)
                    e.State = DomainState.Active;
            },
        }.Register();

        new Execute(ProgramOperation.DetachFromParent)
        {
            FromStates = { DomainState.Active },
            ToStates = { DomainState.Active },
            Execute = (p, _) => 
            {
                p.Portfolio!.AssertAllowed(TypeAllowedBasic.Write, inUserInterface: true, null!);

                using (AuthLogic.Disable())
                {
                    p.Portfolio = null;

                    if (p.Manager != null)
                        p.CreateAlert(DomainAlert.YourDomainWasRemovedFromParentDomain, recipient: p.Manager, groupTarget: p.ToLite());
                }
            }
        }.Register();

        new Execute(ProgramOperation.Archive)
        {
            FromStates = { DomainState.Active },
            ToStates = { DomainState.Archived },
            Execute = (p, args) => {

                using (AuthLogic.Disable())
                    if (p.Projects().Any(prj => prj.State == DomainState.Active))
                        throw new InvalidOperationException(ProgramMessage.CannotArchive0BecauseItHasActiveProjects.NiceToString(p));

                p.State = DomainState.Archived;
                p.Save();
            }
        }.Register();

        new Execute(ProgramOperation.Reactivate)
        {
            FromStates = { DomainState.Archived },
            ToStates = { DomainState.Active },
            Execute = (p, args) => {
                p.State = DomainState.Active;
                p.Save();
            }
        }.Register();

        new Delete(ProgramOperation.Delete)
        {
            FromStates = { DomainState.Active, DomainState.Archived },
            Delete = (e, _) =>
            {
                NotificationConfigLogic.DeleteAllConfigs(e.ToLite());
                e.Delete();
            },
        }.Register();
    }
}
