using Microsoft.AspNetCore.SignalR;
using Signum.Authorization;
using Signum.Utilities;
using System.Collections.Concurrent;

namespace Meros.Protocol;

public interface IProtocolClient
{
    Task ReloadEntities();
    Task UsersChanged();
}

public class ProtocolHub : Hub<IProtocolClient>
{
    public static ConcurrentDictionary<string /*connectionId*/, ProtocolConnection> Connections { get; private set; } = [];

    public override Task OnConnectedAsync()
    {
        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        if (Connections.TryRemove(Context.ConnectionId, out var c))
            ProtocolServer.NotifySignalRClientsUsersChanged(c.Key);
        else
            throw new Exception();
        return base.OnDisconnectedAsync(exception);
    }

    public List<ProtocolConnection> GetConnections(string key)
    {
        return Connections.Values.Where(c => c.Key == key).ToList();
    }

    public Task EnterEntity(string key, Lite<UserEntity> user)
    {
        var newCon = new ProtocolConnection { ConnectionId = Context.ConnectionId, Key = key, User = user };
        if (!Connections.TryAdd(Context.ConnectionId, newCon))
            throw new Exception();
        Groups.AddToGroupAsync(Context.ConnectionId, key);
        ProtocolServer.NotifySignalRClientsUsersChanged(key);
        return Task.CompletedTask;
    }

    public Task SetFocus(string key, string nodeId)
    {
        if (Connections.TryGetValue(Context.ConnectionId, out var c))
        {
            if (key != c.Key)
                throw new Exception();
            c.FocusedId = nodeId;
            ProtocolServer.NotifySignalRClientsUsersChanged(key);
        }
        else
            throw new Exception();

        return Task.CompletedTask;
    }

    public Task ExitEntity(string key)
    {
        if (Connections.TryRemove(Context.ConnectionId, out var c))
        {
            if (key != c.Key)
                throw new Exception();
            Groups.RemoveFromGroupAsync(Context.ConnectionId, key);
            ProtocolServer.NotifySignalRClientsUsersChanged(c.Key);
        }
        else
            throw new Exception();

        return Task.CompletedTask;
    }
}

public class ProtocolConnection
{
    public string Key;
    public string ConnectionId;
    public Lite<UserEntity> User;
    public string? FocusedId;
}
