using Meros.Project;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Signum.API;
using Signum.Authorization;
using Signum.Cache;
using System.Collections.Concurrent;

namespace Meros.Planning.PSC;

public static class ServiceServer
{
    public static IHubContext<ServiceHub, IServiceClient> ServiceHub { get; private set; } = null!;

    public static void Start(WebApplication app)
    {
        app.MapHub<ServiceHub>("/api/servicehub");

        ServiceHub = app.Services.GetService<IHubContext<ServiceHub, IServiceClient>>()!;

        Schema.Current.EntityEvents<ProjectServiceEntity>().Saved += (e, args) => 
        {
            if (!PSC.ServiceHub.IsFocused(e.Project.Id.ToString(), e.Id.ToString()))
                NotifyOnCommit(e.Project);
        };

        Schema.Current.EntityEvents<ProjectServiceEntity>().PreUnsafeDelete += query => { NotifyOnCommit(query.Select(a => a.Project).ToArray()); return null; };

        CacheLogic.BroadcastReceivers.Add("ServiceChanged", args =>
        {
            var projects = args.Split("/").ToHashSet();

            NotifySignalRClientsServiceChanged(projects);
        });
    }

    public static void BroadcastToServers(HashSet<string> projects)
    {
        if (CacheLogic.ServerBroadcast != null)
        {
            projects.Chunk(100).ToList().ForEach(list =>
            {
                var ids = list.ToString("/");

                CacheLogic.ServerBroadcast!.Send("ServiceChanged", ids);
            });
        }
    }

    public static void NotifyOnCommit(params Lite<ProjectEntity>[] recipients)
    {
        var hs = (HashSet<string>)Transaction.UserData.GetOrCreate("ChangedServiceProjects", () => new HashSet<string>());
        hs.AddRange(recipients.Select(p => p.Id.ToString()));

        Transaction.PostRealCommit -= Transaction_PostRealCommit;
        Transaction.PostRealCommit += Transaction_PostRealCommit;
    }

    private static void Transaction_PostRealCommit(Dictionary<string, object> dic)
    {
        var hashSet = (HashSet<string>)dic["ChangedServiceProjects"];

        BroadcastToServers(hashSet);
        NotifySignalRClientsServiceChanged(hashSet);
    }

    private static void NotifySignalRClientsServiceChanged(HashSet<string> hashSet)
    {
        if (ServiceHub != null)
        {
            foreach (var proj in hashSet)
            {
                try
                {
                    ServiceHub.Clients.Group(proj).ServiceChanged();
                }
                catch (Exception ex)
                {
                    ex.LogException();
                }
            }
        }
    }

    public static void NotifySignalRClientsUsersChanged(HashSet<string> hashSet)
    {
        if (ServiceHub != null)
        {
            foreach (var proj in hashSet)
            {
                try
                {
                    ServiceHub.Clients.Group(proj).ServiceUsersChanged();
                }
                catch (Exception ex)
                {
                    ex.LogException();
                }
            }
        }
    }
}
