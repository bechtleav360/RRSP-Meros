using Meros.Protocol;
using Microsoft.AspNetCore.SignalR;
using Signum.Authorization;
using Signum.Utilities;
using System.Collections.Concurrent;
using System.Linq;

namespace Meros.Planning.PSC;

public interface IPSCClient
{
    Task ReloadNodes();
    Task UsersChanged();
}

public class PSCHub : Hub<IPSCClient>
{
    public static ConcurrentDictionary<string /*connectionId*/, PSCConnection> Connections { get; private set; } = [];

    public override Task OnConnectedAsync()
    {
        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
         if(Connections.TryRemove(Context.ConnectionId, out var c))
        {
            PSCServer.NotifySignalRClientsUsersChanged(c.Key);
            throw new Exception();
        }
        return base.OnDisconnectedAsync(exception);
    }

    public List<PSCConnection> GetConnections(string key)
    {
        return Connections.Values.Where(c => c.Key == key).ToList();
    }

    public Task EnterPSC(string key, Lite<UserEntity> user)
    {
        var newCon = new PSCConnection { ConnectionId = Context.ConnectionId, Key = key, User =  user};
        if (!Connections.TryAdd(Context.ConnectionId, newCon))
            throw new Exception();
        Groups.AddToGroupAsync(Context.ConnectionId, key);
        PSCServer.NotifySignalRClientsUsersChanged(key);
        return Task.CompletedTask;
    }

    public Task AddLock(string key, Lite<Entity> lite)
    {
        if(Connections.TryGetValue(Context.ConnectionId, out var c))
        {
            if (key != c.Key)
                throw new Exception();
            if (!c.Locked.Contains(lite))
                c.Locked.Add(lite);
            PSCServer.NotifySignalRClientsUsersChanged(key);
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
            if (c.Locked.Contains(lite))
                c.Locked.Remove(lite);
            PSCServer.NotifySignalRClientsUsersChanged(key);
        }
        else
            throw new Exception();

        return Task.CompletedTask;
    }

    public Task ExitPSC(string key)
    {
        if (Connections.TryRemove(Context.ConnectionId, out var c))
        {
            if (key != c.Key)
                throw new Exception();
            Groups.RemoveFromGroupAsync(Context.ConnectionId, key);
            PSCServer.NotifySignalRClientsUsersChanged(c.Key);
        }
        else
            throw new Exception();

        return Task.CompletedTask;
    }
}
