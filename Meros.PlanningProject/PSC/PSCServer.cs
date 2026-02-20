using Meros.PlanningProject.WorkPackage;
using Meros.Project;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Signum.API;

namespace Meros.PlanningProject.PSC;

public static class PSCServer
{
    public static IHubContext<PSCHub, IPSCClient> PSCHub { get; private set; } = null!;

    public static void Start(WebServerBuilder wsb)
    {
        if (wsb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        wsb.WebApplication.MapHub<PSCHub>("/api/pschub");

        PSCHub = wsb.WebApplication.Services.GetService<IHubContext<PSCHub, IPSCClient>>()!;

        Schema.Current.EntityEvents<GoalEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<GoalEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<RequirementEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<RequirementEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<ServiceEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ServiceEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<DeliverableEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<DeliverableEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<AssumptionEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<AssumptionEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<ConstraintEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ConstraintEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<ServiceTemplateEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ServiceTemplateEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<ChangeRequestEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ChangeRequestEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<ProjectWorkPackageEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ProjectWorkPackageEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

    }

    public static void NotifyOnCommit()
    {      
        Transaction.PostRealCommit -= Transaction_PostRealCommit;
        Transaction.PostRealCommit += Transaction_PostRealCommit;
    }

    public static void AddSingleId(IProjectScope scope) => AddIds(scope, [scope.Parent?.Id]);
    public static void AddIds(IProjectScope scope, List<PrimaryKey?> parentIds) => AddIds(scope.GetType(), scope.Domain, parentIds);
    public static void AddIds(Type type, Lite<IDomainEntity>? domain, List<PrimaryKey?> parentIds) => AddIdsPrivate($"{TypeLogic.GetCleanName(type)}{domain?.Key() ?? "Null"}", parentIds);
    public static void AddProjectPlan(Lite<ProjectPlanEntity> pp) => AddIdsPrivate($"ProjectPlan{pp.Id}", []);

    static void AddIdsPrivate(string hubKey, List<PrimaryKey?> parentIds)
    {
        var pd = (Dictionary<string, HashSet<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, HashSet<string>>());
        pd.GetOrCreate(hubKey).AddRange(parentIds.Select(a => a?.ToString() ?? "Null"));
    }

    private static void Transaction_PostRealCommit(Dictionary<string, object> dic)
    {
        if(dic.TryGetValue("ParentDic", out var pd))
            foreach (var key in ((Dictionary<string, HashSet<string>>)pd).Keys)
            {
                NotifySignalRClientsReloadParents(key);
            }
    }

    public static void NotifySignalRClientsReloadParents(string key)
    {
        if (PSCHub != null)
        {
            try
            {
                PSCHub.Clients.Group(key).ReloadNodes();
            }
            catch (Exception ex)
            {
                ex.LogException();
            }
        }
    }

    public static void NotifySignalRClientsUsersChanged(string key)
    {
        if (PSCHub != null)
        {
            try
            {
                PSCHub.Clients.Group(key).UsersChanged();
            }
            catch (Exception ex)
            {
                ex.LogException();
            }
        }
    }
}
