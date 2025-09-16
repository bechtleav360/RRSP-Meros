using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Signum.API;

namespace Meros.Protocol;

public static class ProtocolServer
{
    public static IHubContext<ProtocolHub, IProtocolClient> ProtocolHub { get; private set; } = null!;

    public static void Start(WebServerBuilder wsb)
    {
        if (wsb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        wsb.WebApplication.MapHub<ProtocolHub>("/api/protocolhub");

        ProtocolHub = wsb.WebApplication.Services.GetService<IHubContext<ProtocolHub, IProtocolClient>>()!;

        Schema.Current.EntityEvents<ProtocolPointEntity>().Saved += (e, args) => { 
            if(e.MeetingProtocol != null) 
                NotifyOnCommit(new Dictionary<Lite<MeetingProtocolEntity>, bool> { { e.MeetingProtocol, true } }); 
        };
        Schema.Current.EntityEvents<ProtocolPointEntity>().PreUnsafeDelete += query => { 
            var dic = query.Select(pp => pp.MeetingProtocol).NotNull().ToList().Distinct().ToDictionary(a => a, a => true);
            NotifyOnCommit(dic); 
            return null; 
        };
    }

    public static void NotifyOnCommit(Dictionary<Lite<MeetingProtocolEntity>, bool> savedProtocolPoints)
    {
        var dic = (Dictionary<Lite<MeetingProtocolEntity>, bool>)Transaction.UserData.GetOrCreate("ProtocolDic", () => new Dictionary<Lite<MeetingProtocolEntity>, bool>());
        dic.SetRange(savedProtocolPoints);
        Transaction.PostRealCommit -= Transaction_PostRealCommit;
        Transaction.PostRealCommit += Transaction_PostRealCommit;
    }

    private static void Transaction_PostRealCommit(Dictionary<string, object> dic)
    {
        var pd = (Dictionary<Lite<MeetingProtocolEntity>, bool>)dic["ProtocolDic"];
        foreach (var lite in pd.Keys)
        {
            NotifySignalRClientsReloadEntities(lite.Key());
        }
    }

    public static void NotifySignalRClientsReloadEntities(string liteKey)
    {
        if (ProtocolHub != null)
        {
            try
            {
                ProtocolHub.Clients.Group(liteKey).ReloadEntities();
            }
            catch (Exception ex)
            {
                ex.LogException();
            }
        }
    }

    public static void NotifySignalRClientsUsersChanged(string liteKey)
    {
        if (ProtocolHub != null)
        {
            try
            {
                ProtocolHub.Clients.Group(liteKey).UsersChanged();
            }
            catch (Exception ex)
            {
                ex.LogException();
            }
        }
    }
}
