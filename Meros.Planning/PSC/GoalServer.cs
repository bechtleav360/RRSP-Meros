using Meros.Project;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Signum.API;
using Signum.Authorization;
using Signum.Cache;
using System.Collections.Concurrent;

namespace Meros.Planning.PSC;

public static class GoalServer
{
    public static IHubContext<GoalHub, IGoalClient> GoalHub { get; private set; } = null!;

    public static void Start(WebApplication app)
    {
        app.MapHub<GoalHub>("/api/goalhub");

        GoalHub = app.Services.GetService<IHubContext<GoalHub, IGoalClient>>()!;

        Schema.Current.EntityEvents<ProjectGoalEntity>().Saved += (e, args) => 
        {
            if(!PSC.GoalHub.IsFocused(e.Project.Id.ToString(), e.Id.ToString()))
                NotifyOnCommit(e.Project);
        };
        Schema.Current.EntityEvents<ProjectGoalEntity>().PreUnsafeDelete += query => { NotifyOnCommit(query.Select(a => a.Project).ToArray()); return null; };

        CacheLogic.BroadcastReceivers.Add("GoalChanged", args =>
        {
            var projects = args.Split("/").ToHashSet();

            NotifySignalRClientsGoalChanged(projects);
        });
    }

    public static void BroadcastToServers(HashSet<string> projects)
    {
        if (CacheLogic.ServerBroadcast != null)
        {
            projects.Chunk(100).ToList().ForEach(list =>
            {
                var ids = list.ToString("/");

                CacheLogic.ServerBroadcast!.Send("GoalChanged", ids);
            });
        }
    }

    public static void NotifyOnCommit(params Lite<ProjectEntity>[] recipients)
    {
        var hs = (HashSet<string>)Transaction.UserData.GetOrCreate("ChangedGoalProjects", () => new HashSet<string>());
        hs.AddRange(recipients.Select(p => p.Id.ToString()));

        Transaction.PostRealCommit -= Transaction_PostRealCommit;
        Transaction.PostRealCommit += Transaction_PostRealCommit;
    }

    private static void Transaction_PostRealCommit(Dictionary<string, object> dic)
    {
        var hashSet = (HashSet<string>)dic["ChangedGoalProjects"];

        BroadcastToServers(hashSet);
        NotifySignalRClientsGoalChanged(hashSet);
    }

    private static void NotifySignalRClientsGoalChanged(HashSet<string> hashSet)
    {
        if (GoalHub != null)
        {
            foreach (var proj in hashSet)
            {
                try
                {
                    GoalHub.Clients.Group(proj).GoalChanged();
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
        if (GoalHub != null)
        {
            foreach (var proj in hashSet)
            {
                try
                {
                    GoalHub.Clients.Group(proj).GoalUsersChanged();
                }
                catch (Exception ex)
                {
                    ex.LogException();
                }
            }
        }
    }
}
