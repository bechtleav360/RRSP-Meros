using Aspose.Pdf;
using Meros.Planning.WorkPackage;
using Meros.Project;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Signum.API;

namespace Meros.Planning.PSC;

public static class PSCServer
{
    public static IHubContext<PSCHub, IPSCClient> PSCHub { get; private set; } = null!;

    public static void Start(WebServerBuilder wsb)
    {
        if (wsb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        wsb.WebApplication.MapHub<PSCHub>("/api/pschub");

        PSCHub = wsb.WebApplication.Services.GetService<IHubContext<PSCHub, IPSCClient>>()!;

        Schema.Current.EntityEvents<ProjectGoalEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ProjectGoalEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<ProjectRequirementEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ProjectRequirementEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<ProjectServiceEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ProjectServiceEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<ProjectDeliverableEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ProjectDeliverableEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<ProjectAssumptionEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ProjectAssumptionEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<ProjectConstraintEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ProjectConstraintEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<ServiceTemplateEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ServiceTemplateEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

        Schema.Current.EntityEvents<ProjectChangeRequestEntity>().Saved += (e, args) => { NotifyOnCommit(); };
        Schema.Current.EntityEvents<ProjectChangeRequestEntity>().PreUnsafeDelete += query => { NotifyOnCommit(); return null; };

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
        var pd= (Dictionary<string, List<string>>)dic["ParentDic"];
        foreach (var key in pd.Keys)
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
