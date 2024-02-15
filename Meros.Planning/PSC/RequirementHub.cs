using Microsoft.AspNetCore.SignalR;
using Signum.Authorization;
using Signum.Utilities;
using System.Collections.Concurrent;

namespace Meros.Planning.PSC;

public interface IRequirementClient
{
    Task RequirementChanged();
    Task RequirementUsersChanged();
}

public class RequirementHub : Hub<IRequirementClient>
{
    public static ConcurrentDictionary<string /*connectionId*/, PSCConnection> Connections { get; private set; } = [];

    public override Task OnConnectedAsync()
    {
        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
         if(Connections.TryRemove(Context.ConnectionId, out var c))
            RequirementServer.NotifySignalRClientsUsersChanged([c.ProjectId]);
        else
            throw new Exception();
        return base.OnDisconnectedAsync(exception);
    }

    public List<PSCConnection> GetConnections(string projectId)
    {
        return Connections.Values.Where(c => c.ProjectId == projectId).ToList();
    }

    public static bool IsFocused(string projectId, string nodeId)
    {
        return Connections.Values.Any(c => c.ProjectId == projectId && c.FocusedId == nodeId);
    }

    public Task EnterRequirement(string projectId, Lite<UserEntity> user)
    {
        var newCon = new PSCConnection { ConnectionId = Context.ConnectionId, ProjectId = projectId, User =  user};
        if (!Connections.TryAdd(Context.ConnectionId, newCon))
            throw new Exception();
        Groups.AddToGroupAsync(Context.ConnectionId, projectId);
        RequirementServer.NotifySignalRClientsUsersChanged([projectId]);
        return Task.CompletedTask;
    }

    public Task SetFocus(string projectId, string nodeId)
    {
        if(Connections.TryGetValue(Context.ConnectionId, out var c))
        {
            if (projectId != c.ProjectId)
                throw new Exception();
            c.FocusedId = nodeId;
            RequirementServer.NotifySignalRClientsUsersChanged([projectId]);
        }
        else
            throw new Exception();

        return Task.CompletedTask;
    }

    public Task ExitRequirement(string projectId)
    {
        if (Connections.TryRemove(Context.ConnectionId, out var c))
        {
            if (projectId != c.ProjectId)
                throw new Exception();
            Groups.RemoveFromGroupAsync(Context.ConnectionId, projectId);
            RequirementServer.NotifySignalRClientsUsersChanged([c.ProjectId]);
        }
        else
            throw new Exception();

        return Task.CompletedTask;
    }
}
