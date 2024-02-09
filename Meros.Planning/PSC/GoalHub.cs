using Microsoft.AspNetCore.SignalR;
using Signum.Authorization;
using Signum.Utilities;
using System.Collections.Concurrent;

namespace Meros.Planning.PSC;


public interface IGoalClient
{
    Task GoalChanged();
    Task GoalUsersChanged();
}

public class GoalHub : Hub<IGoalClient>
{
    public static ConcurrentDictionary<string /*connectionId*/, GoalConnection> Connections { get; private set; } = [];

    public override Task OnConnectedAsync()
    {
        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
         if(Connections.TryRemove(Context.ConnectionId, out var c))
            GoalServer.NotifySignalRClientsUsersChanged([c.ProjectId]);
        else
            throw new Exception();
        return base.OnDisconnectedAsync(exception);
    }

    public List<GoalConnection> GetConnections(string projectId)
    {
        return Connections.Values.Where(c => c.ProjectId == projectId).ToList();
    }

    public class MiniLite
    {
        public int Id { get; set; }
        public string Name { get; set; }
    }

    public Task EnterGoal(string projectId, Lite<UserEntity> user)
    {
        var newCon = new GoalConnection { ConnectionId = Context.ConnectionId, ProjectId = projectId, User =  user};
        if (!Connections.TryAdd(Context.ConnectionId, newCon))
            throw new Exception();
        
        GoalServer.NotifySignalRClientsUsersChanged([projectId]);
        return Groups.AddToGroupAsync(Context.ConnectionId, projectId);
    }

    public Task SetFocus(string projectId, string nodeId)
    {
        if(Connections.TryGetValue(Context.ConnectionId, out var c))
        {
            if (projectId != c.ProjectId)
                throw new Exception();
            c.FocusedId = nodeId;
            GoalServer.NotifySignalRClientsUsersChanged([projectId]);
        }
        else
            throw new Exception();

        GoalServer.NotifySignalRClientsUsersChanged([projectId]);
        return Task.CompletedTask;
    }

    public Task LostFocus(string projectId)
    {
        if (Connections.TryGetValue(Context.ConnectionId, out var c))
        {
            if (projectId != c.ProjectId)
                throw new Exception();
            c.FocusedId = null;
            GoalServer.NotifySignalRClientsUsersChanged([projectId]);
        }
        else
            throw new Exception();

      
        return Task.CompletedTask;
    }

    public Task ExitGoal(string projectId)
    {
        if (Connections.TryRemove(Context.ConnectionId, out var c))
        {
            if (projectId != c.ProjectId)
                throw new Exception();
            GoalServer.NotifySignalRClientsUsersChanged([c.ProjectId]);
        }
        else
            throw new Exception();

        return Groups.RemoveFromGroupAsync(Context.ConnectionId, projectId);
    }
}


public class GoalConnection
{
    public string ProjectId;
    public string ConnectionId;
    public Lite<UserEntity> User;
    public string? FocusedId;
}
