using Meros.Project;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Signum.API;
using Signum.Authorization;
using Signum.Cache;
using System.Collections.Concurrent;

namespace Meros.Planning.PSC;

public static class RequirementServer
{
    public static IHubContext<RequirementHub, IRequirementClient> RequirementHub { get; private set; } = null!;

    public static void Start(WebApplication app)
    {
        app.MapHub<RequirementHub>("/api/requirementhub");

        RequirementHub = app.Services.GetService<IHubContext<RequirementHub, IRequirementClient>>()!;

        Schema.Current.EntityEvents<ProjectRequirementEntity>().Saved += (e, args) =>
        {
            if (!PSC.RequirementHub.IsFocused(e.Project.Id.ToString(), e.Id.ToString()))
                NotifyOnCommit(e.Project);
        };

        Schema.Current.EntityEvents<ProjectRequirementEntity>().PreUnsafeDelete += query => { NotifyOnCommit(query.Select(a => a.Project).ToArray()); return null; };

        CacheLogic.BroadcastReceivers.Add("RequirementChanged", args =>
        {
            var projects = args.Split("/").ToHashSet();

            NotifySignalRClientsRequirementChanged(projects);
        });
    }

    public static void BroadcastToServers(HashSet<string> projects)
    {
        if (CacheLogic.ServerBroadcast != null)
        {
            projects.Chunk(100).ToList().ForEach(list =>
            {
                var ids = list.ToString("/");

                CacheLogic.ServerBroadcast!.Send("RequirementChanged", ids);
            });
        }
    }

    public static void NotifyOnCommit(params Lite<ProjectEntity>[] recipients)
    {
        var hs = (HashSet<string>)Transaction.UserData.GetOrCreate("ChangedRequirementProjects", () => new HashSet<string>());
        hs.AddRange(recipients.Select(p => p.Id.ToString()));

        Transaction.PostRealCommit -= Transaction_PostRealCommit;
        Transaction.PostRealCommit += Transaction_PostRealCommit;
    }

    private static void Transaction_PostRealCommit(Dictionary<string, object> dic)
    {
        var hashSet = (HashSet<string>)dic["ChangedRequirementProjects"];

        BroadcastToServers(hashSet);
        NotifySignalRClientsRequirementChanged(hashSet);
    }

    private static void NotifySignalRClientsRequirementChanged(HashSet<string> hashSet)
    {
        if (RequirementHub != null)
        {
            foreach (var proj in hashSet)
            {
                try
                {
                    RequirementHub.Clients.Group(proj).RequirementChanged();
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
        if (RequirementHub != null)
        {
            foreach (var proj in hashSet)
            {
                try
                {
                    RequirementHub.Clients.Group(proj).RequirementUsersChanged();
                }
                catch (Exception ex)
                {
                    ex.LogException();
                }
            }
        }
    }
}
