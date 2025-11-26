using Microsoft.AspNetCore.SignalR;

namespace Meros.Tasks;


public interface IDomainClient
{
    Task DomainChanged();
}

public class DomainHub : Hub<IDomainClient>
{
    public override Task OnConnectedAsync()
    {
        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        return base.OnDisconnectedAsync(exception);
    }

    public Task EnterDomain(string domainKey)
    {
        return this.Groups.AddToGroupAsync(this.Context.ConnectionId, domainKey);
    }

    public Task ExitDomain(string domainKey)
    {
        return this.Groups.RemoveFromGroupAsync(this.Context.ConnectionId, domainKey);
    }
}
