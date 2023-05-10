using Microsoft.AspNetCore.SignalR;

namespace Agile360.App.Working;


public interface IProjectClient
{
    Task ProjectChanged();
}

public class ProjectHub : Hub<IProjectClient>
{
    public override Task OnConnectedAsync()
    {
        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        return base.OnDisconnectedAsync(exception);
    }

    public Task EnterProject(string projectId)
    {
        return this.Groups.AddToGroupAsync(this.Context.ConnectionId, projectId);
    }

    public Task ExitProject(string projectId)
    {
        return this.Groups.RemoveFromGroupAsync(this.Context.ConnectionId, projectId);
    }
}
