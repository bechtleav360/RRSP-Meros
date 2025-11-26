using Meros.Project;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Signum.API;
using Signum.Cache;

namespace Meros.Tasks;

public static class DomainServer
{
    public static IHubContext<DomainHub, IDomainClient> DomainHub { get; private set; } = null!;

    public static void Start(WebServerBuilder wsb)
    {
        if (wsb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        wsb.WebApplication.MapHub<DomainHub>("/api/domainhub");
        DomainHub = wsb.WebApplication.Services.GetService<IHubContext<DomainHub, IDomainClient>>()!;

        Schema.Current.EntityEvents<TaskEntity>().Saved += (e, args) => NotifyOnCommit(e.Domain);
        Schema.Current.EntityEvents<TaskEntity>().PreUnsafeDelete += query => { NotifyOnCommit(query.Select(a => a.Domain).ToArray()); return null; };

        Schema.Current.EntityEvents<CommentEntity>().Saved += (e, args) => NotifyOnCommit(e.Task.InDB(t=>t.Domain));
        Schema.Current.EntityEvents<CommentEntity>().PreUnsafeDelete += query => { NotifyOnCommit(query.Select(a => a.Task.Entity.Domain).ToArray()); return null; };

        Schema.Current.EntityEvents<AttachmentEntity>().Saved += (e, args) => NotifyOnCommit(e.Task.InDB(t => t.Domain));
        Schema.Current.EntityEvents<AttachmentEntity>().PreUnsafeDelete += query => { NotifyOnCommit(query.Select(a => a.Task.Entity.Domain).ToArray()); return null; };

        CacheLogic.BroadcastReceivers.Add("DomainChanged", args =>
        {
            var users = args.Split("/").Select(a => Lite.Parse<IDomainEntity>(a)).ToHashSet();

            NotifySignalRClients(users);
        });
    }

    public static void BroadcastToServers(HashSet<Lite<IDomainEntity>> users)
    {
        if (CacheLogic.ServerBroadcast != null)
        {
            users.Chunk(100).ToList().ForEach(list =>
            {
                var ids = list.ToString(a => a.Key(), "/");

                CacheLogic.ServerBroadcast!.Send("DomainChanged", ids);
            });
        }
    }
    
    public static void NotifyOnCommit(params Lite<IDomainEntity>[] recipients)
    {
        var hs = (HashSet<Lite<IDomainEntity>>)Transaction.UserData.GetOrCreate("ChangedDomains", () => new HashSet<Lite<IDomainEntity>>());
        hs.AddRange(recipients);

        Transaction.PostRealCommit -= Transaction_PostRealCommit;
        Transaction.PostRealCommit += Transaction_PostRealCommit;
    }

    private static void Transaction_PostRealCommit(Dictionary<string, object> dic)
    {
        var hashSet = (HashSet<Lite<IDomainEntity>>)dic["ChangedDomains"];

        BroadcastToServers(hashSet);
        NotifySignalRClients(hashSet);
    }

    private static void NotifySignalRClients(HashSet<Lite<IDomainEntity>> hashSet)
    {
        if (DomainHub != null)
        {
            foreach (var domain in hashSet)
            {
                try
                {
                    DomainHub.Clients.Group(domain.Key()).DomainChanged();
                }
                catch (Exception ex)
                {
                    ex.LogException();
                }
            }
        }
    }
}
