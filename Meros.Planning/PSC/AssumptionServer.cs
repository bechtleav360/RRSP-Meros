using Meros.Project;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Signum.API;
using Signum.Authorization;
using Signum.Cache;
using System.Collections.Concurrent;

namespace Meros.Planning.PSC;

public static class AssumptionServer
{
    public static IHubContext<AssumptionHub, IAssumptionClient> AssumptionHub { get; private set; } = null!;

    public static void Start(WebApplication app)
    {
        app.MapHub<AssumptionHub>("/api/assumptionhub");

        AssumptionHub = app.Services.GetService<IHubContext<AssumptionHub, IAssumptionClient>>()!;

        Schema.Current.EntityEvents<ProjectAssumptionEntity>().Saved += (e, args) => 
        {
            if (!PSC.AssumptionHub.IsFocused(e.Project.Id.ToString(), e.Id.ToString()))
                NotifyOnCommit(e.Project);
        };
        Schema.Current.EntityEvents<ProjectAssumptionEntity>().PreUnsafeDelete += query => { NotifyOnCommit(query.Select(a => a.Project).ToArray()); return null; };

        CacheLogic.BroadcastReceivers.Add("AssumptionChanged", args =>
        {
            var projects = args.Split("/").ToHashSet();

            NotifySignalRClientsAssumptionChanged(projects);
        });
    }

    public static void BroadcastToServers(HashSet<string> projects)
    {
        if (CacheLogic.ServerBroadcast != null)
        {
            projects.Chunk(100).ToList().ForEach(list =>
            {
                var ids = list.ToString("/");

                CacheLogic.ServerBroadcast!.Send("AssumptionChanged", ids);
            });
        }
    }

    public static void NotifyOnCommit(params Lite<ProjectEntity>[] recipients)
    {
        var hs = (HashSet<string>)Transaction.UserData.GetOrCreate("ChangedAssumptionProjects", () => new HashSet<string>());
        hs.AddRange(recipients.Select(p => p.Id.ToString()));

        Transaction.PostRealCommit -= Transaction_PostRealCommit;
        Transaction.PostRealCommit += Transaction_PostRealCommit;
    }

    private static void Transaction_PostRealCommit(Dictionary<string, object> dic)
    {
        var hashSet = (HashSet<string>)dic["ChangedAssumptionProjects"];

        BroadcastToServers(hashSet);
        NotifySignalRClientsAssumptionChanged(hashSet);
    }

    private static void NotifySignalRClientsAssumptionChanged(HashSet<string> hashSet)
    {
        if (AssumptionHub != null)
        {
            foreach (var proj in hashSet)
            {
                try
                {
                    AssumptionHub.Clients.Group(proj).AssumptionChanged();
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
        if (AssumptionHub != null)
        {
            foreach (var proj in hashSet)
            {
                try
                {
                    AssumptionHub.Clients.Group(proj).AssumptionUsersChanged();
                }
                catch (Exception ex)
                {
                    ex.LogException();
                }
            }
        }
    }
}
