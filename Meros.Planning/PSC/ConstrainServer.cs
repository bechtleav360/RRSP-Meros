using Meros.Project;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Signum.API;
using Signum.Authorization;
using Signum.Cache;
using System.Collections.Concurrent;

namespace Meros.Planning.PSC;

public static class ConstrainServer
{
    public static IHubContext<ConstrainHub, IConstrainClient> ConstrainHub { get; private set; } = null!;

    public static void Start(WebApplication app)
    {
        app.MapHub<ConstrainHub>("/api/constrainhub");

        ConstrainHub = app.Services.GetService<IHubContext<ConstrainHub, IConstrainClient>>()!;

        Schema.Current.EntityEvents<ProjectConstrainEntity>().Saved += (e, args) => 
        { 
            if (!PSC.ConstrainHub.IsFocused(e.Project.Id.ToString(), e.Id.ToString())) 
                NotifyOnCommit(e.Project); 
        };
        Schema.Current.EntityEvents<ProjectConstrainEntity>().PreUnsafeDelete += query => { NotifyOnCommit(query.Select(a => a.Project).ToArray()); return null; };

        CacheLogic.BroadcastReceivers.Add("ConstrainChanged", args =>
        {
            var projects = args.Split("/").ToHashSet();

            NotifySignalRClientsConstrainChanged(projects);
        });
    }

    public static void BroadcastToServers(HashSet<string> projects)
    {
        if (CacheLogic.ServerBroadcast != null)
        {
            projects.Chunk(100).ToList().ForEach(list =>
            {
                var ids = list.ToString("/");

                CacheLogic.ServerBroadcast!.Send("ConstrainChanged", ids);
            });
        }
    }

    public static void NotifyOnCommit(params Lite<ProjectEntity>[] recipients)
    {
        var hs = (HashSet<string>)Transaction.UserData.GetOrCreate("ChangedConstrainProjects", () => new HashSet<string>());
        hs.AddRange(recipients.Select(p => p.Id.ToString()));

        Transaction.PostRealCommit -= Transaction_PostRealCommit;
        Transaction.PostRealCommit += Transaction_PostRealCommit;
    }

    private static void Transaction_PostRealCommit(Dictionary<string, object> dic)
    {
        var hashSet = (HashSet<string>)dic["ChangedConstrainProjects"];

        BroadcastToServers(hashSet);
        NotifySignalRClientsConstrainChanged(hashSet);
    }

    private static void NotifySignalRClientsConstrainChanged(HashSet<string> hashSet)
    {
        if (ConstrainHub != null)
        {
            foreach (var proj in hashSet)
            {
                try
                {
                    ConstrainHub.Clients.Group(proj).ConstrainChanged();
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
        if (ConstrainHub != null)
        {
            foreach (var proj in hashSet)
            {
                try
                {
                    ConstrainHub.Clients.Group(proj).ConstrainUsersChanged();
                }
                catch (Exception ex)
                {
                    ex.LogException();
                }
            }
        }
    }
}
