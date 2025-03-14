using Meros.Planning.PSC;
using Microsoft.AspNetCore.SignalR;
using Signum.Authorization;
using Signum.Utilities;
using System.Collections.Concurrent;
using System.Linq;

namespace Meros.Planning.WorkPackage;

public interface IWPClient
{
    Task ReloadNodes();
    Task UsersChanged();
}

public class WorkPackageHub : Hub<IWPClient>
{
    public static ConcurrentDictionary<string /*connectionId*/, PSCConnection> Connections { get; private set; } = [];

    public override Task OnConnectedAsync()
    {
        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        if (Connections.TryRemove(Context.ConnectionId, out var c))
        {
            WorkPackageServer.NotifySignalRClientsUsersChanged(c.Key);
        }
        return base.OnDisconnectedAsync(exception);
    }

    public List<PSCConnection> GetConnections(string key)
    {
        return Connections.Values.Where(c => c.Key == key).ToList();
    }

    public Task EnterPlanner(string key, Lite<UserEntity> user)
    {
        var newCon = new PSCConnection { ConnectionId = Context.ConnectionId, Key = key, User = user };
        if (!Connections.TryAdd(Context.ConnectionId, newCon))
            throw new Exception();
        Groups.AddToGroupAsync(Context.ConnectionId, key);
        WorkPackageServer.NotifySignalRClientsUsersChanged(key);
        return Task.CompletedTask;
    }

    public Task AddLock(string key, Lite<Entity> lite)
    {
        if (Connections.TryGetValue(Context.ConnectionId, out var c))
        {
            if (key != c.Key)
                throw new Exception();
            if (!c.Locked.Contains(lite))
                c.Locked.Add(lite);
            WorkPackageServer.NotifySignalRClientsUsersChanged(key);
        }
        else
            throw new Exception();

        return Task.CompletedTask;
    }

    public Task RemoveLock(string key, Lite<Entity> lite)
    {
        if (Connections.TryGetValue(Context.ConnectionId, out var c))
        {
            if (key != c.Key)
                throw new Exception();
            c.Locked.Remove(lite);
            WorkPackageServer.NotifySignalRClientsUsersChanged(key);
        }
        else
            throw new Exception();

        return Task.CompletedTask;
    }

    public Task ExitPlanner(string key)
    {
        if (Connections.TryRemove(Context.ConnectionId, out var c))
        {
            if (key != c.Key)
                throw new Exception();
            Groups.RemoveFromGroupAsync(Context.ConnectionId, key);
            WorkPackageServer.NotifySignalRClientsUsersChanged(c.Key);
        }
        else
            throw new Exception();

        return Task.CompletedTask;
    }
}
