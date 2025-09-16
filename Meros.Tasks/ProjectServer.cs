using Meros.Project;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Signum.API;
using Signum.Cache;

namespace Meros.Tasks;

public static class ProjectServer
{
    public static IHubContext<ProjectHub, IProjectClient> ProjectHub { get; private set; } = null!;

    public static void Start(WebServerBuilder wsb)
    {
        if (wsb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        wsb.WebApplication.MapHub<ProjectHub>("/api/projecthub");
        ProjectHub = wsb.WebApplication.Services.GetService<IHubContext<ProjectHub, IProjectClient>>()!;

        Schema.Current.EntityEvents<TaskEntity>().Saved += (e, args) => NotifyOnCommit(e.Project);
        Schema.Current.EntityEvents<TaskEntity>().PreUnsafeDelete += query => { NotifyOnCommit(query.Select(a => a.Project).ToArray()); return null; };

        Schema.Current.EntityEvents<CommentEntity>().Saved += (e, args) => NotifyOnCommit(e.Task.InDB(t=>t.Project));
        Schema.Current.EntityEvents<CommentEntity>().PreUnsafeDelete += query => { NotifyOnCommit(query.Select(a => a.Task.Entity.Project).ToArray()); return null; };

        Schema.Current.EntityEvents<AttachmentEntity>().Saved += (e, args) => NotifyOnCommit(e.Task.InDB(t => t.Project));
        Schema.Current.EntityEvents<AttachmentEntity>().PreUnsafeDelete += query => { NotifyOnCommit(query.Select(a => a.Task.Entity.Project).ToArray()); return null; };

        CacheLogic.BroadcastReceivers.Add("ProjectChanged", args =>
        {
            var users = args.Split("/").Select(a => Lite.ParsePrimaryKey<ProjectEntity>(a)).ToHashSet();

            NotifySignalRClients(users);
        });
    }

    public static void BroadcastToServers(HashSet<Lite<ProjectEntity>> users)
    {
        if (CacheLogic.ServerBroadcast != null)
        {
            users.Chunk(100).ToList().ForEach(list =>
            {
                var ids = list.ToString(a => a.Id.ToString(), "/");

                CacheLogic.ServerBroadcast!.Send("ProjectChanged", ids);
            });
        }
    }
    
    public static void NotifyOnCommit(params Lite<ProjectEntity>[] recipients)
    {
        var hs = (HashSet<Lite<ProjectEntity>>)Transaction.UserData.GetOrCreate("ChangedProjects", () => new HashSet<Lite<ProjectEntity>>());
        hs.AddRange(recipients);

        Transaction.PostRealCommit -= Transaction_PostRealCommit;
        Transaction.PostRealCommit += Transaction_PostRealCommit;
    }

    private static void Transaction_PostRealCommit(Dictionary<string, object> dic)
    {
        var hashSet = (HashSet<Lite<ProjectEntity>>)dic["ChangedProjects"];

        BroadcastToServers(hashSet);
        NotifySignalRClients(hashSet);
    }

    private static void NotifySignalRClients(HashSet<Lite<ProjectEntity>> hashSet)
    {
        if (ProjectHub != null)
        {
            foreach (var proj in hashSet)
            {
                try
                {
                    ProjectHub.Clients.Group(proj.Id.ToString()).ProjectChanged();
                }
                catch (Exception ex)
                {
                    ex.LogException();
                }
            }
        }
    }
}
