using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Signum.API;

namespace Meros.PlanningProject.WorkPackage;

public static class WorkPackageServer
{
    public static IHubContext<WorkPackageHub, IWPClient> WPHub { get; private set; } = null!;

    public static void Start(WebServerBuilder wsb)
    {
        if (wsb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        wsb.WebApplication.MapHub<WorkPackageHub>("/api/wphub");

        WPHub = wsb.WebApplication.Services.GetService<IHubContext<WorkPackageHub, IWPClient>>()!;

        Schema.Current.EntityEvents<ProjectWorkPackageEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ProjectWorkPackageEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

    }

    public static void NotifyOnCommit()
    {
        Transaction.PostRealCommit -= Transaction_PostRealCommit;
        Transaction.PostRealCommit += Transaction_PostRealCommit;
    }

    private static void Transaction_PostRealCommit(Dictionary<string, object> dic)
    {
        if (dic.TryGetValue("ParentDic", out var pd))
            foreach (var key in ((Dictionary<string, HashSet<string>>)pd).Keys)
            {
                NotifySignalRClientsReloadParents(key);
            }
    }

    public static void NotifySignalRClientsReloadParents(string key)
    {
        if (WPHub != null)
        {
            try
            {
                WPHub.Clients.Group(key).ReloadNodes();
            }
            catch (Exception ex)
            {
                ex.LogException();
            }
        }
    }

    public static void NotifySignalRClientsUsersChanged(string key)
    {
        if (WPHub != null)
        {
            try
            {
                WPHub.Clients.Group(key).UsersChanged();
            }
            catch (Exception ex)
            {
                ex.LogException();
            }
        }
    }
}
