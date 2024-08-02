using Signum.Authorization;
using System.Net.Http;
using System.Net.Http.Headers;
using Microsoft.VisualStudio.Services.WebApi;
using Microsoft.VisualStudio.Services.Common;
using Microsoft.TeamFoundation.WorkItemTracking.WebApi;
using Microsoft.VisualStudio.Services.WebApi.Patch.Json;
using Meros.Project;

namespace Meros.Planning.WorkPackage;



public partial class WorkPackageTFSSynchronizer
{ 
  
    static readonly string[] achievedDoneStates = new string[] { "Closed", "Done" };
    static readonly string[] achievedUndoneStates = new string[] { "Removed", "Inactive" };

    HttpClient client;

    ProjectEntity project;
    VssConnection connection;

    public WorkPackageTFSSynchronizer(Lite<ProjectEntity> proj)
    {
        this.project = proj.Retrieve();

        if (project.Mixin<ProjectTaskMixin>().SyncIntegration == null)
            throw new ApplicationException($"Project {project} has not {ModifiableEntity.NicePropertyName(() => project.Mixin<ProjectTaskMixin>().SyncIntegration)} set");

        //OAuth not allowed onPremise https://docs.microsoft.com/en-us/azure/devops/integrate/get-started/authentication/oauth?view=azure-devops
        var pat = Database.Query<AccessTokenEntity>().Where(a => (a.Project.Is(project) || a.Project == null) && a.AccessTokenType.Is(AccessTokenTask.TFS)).OrderBy(a => a.Project == null ? 1 : 0).FirstOrDefault();

        if (pat == null)
            throw new ApplicationException($"No {typeof(AccessTokenEntity).NiceName()} found for user {UserEntity.Current} compatible with project {project}");

        AuthenticationHeaderValue authenticationHeader;
        VssCredentials creds = new VssBasicCredential(string.Empty, pat.PersonalAccessToken);
        VssConnection connection = new VssConnection(new Uri(project.Mixin<ProjectTaskMixin>().SyncIntegration!.Url), creds);
        authenticationHeader = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(Encoding.ASCII.GetBytes(string.Format("{0}:{1}", "", pat.PersonalAccessToken))));
        this.connection = connection;
        
        client = new HttpClient();
        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        client.DefaultRequestHeaders.Authorization = authenticationHeader;
    }

    SyncState currentSyncState = null!; 
    public int SyncTFS(DateOnly minDate, DateOnly maxDate)
    {
        this.currentSyncState = new SyncState();
        if(!SynchronizationLogic.CurrentSyncs.TryAdd(this.project.ToLite(), this.currentSyncState))
        {
            throw new InvalidOperationException("Already Synchronizing");
        }

        try
        {
            int changes = 0;
            changes += SyncLabels();
            changes += SyncBoardsColumns();
            changes += SyncMembers();
            changes += SyncWorkItems(minDate, maxDate);
            return changes;
        }
        finally
        {
#pragma warning disable CA2219 // Do not raise exceptions in finally clauses
            SynchronizationLogic.CurrentSyncs.TryRemove(this.project.ToLite(), out var oldValue);
            if (oldValue != this.currentSyncState)
                throw new InvalidOperationException("Inconsistent state");
#pragma warning restore CA2219 // Do not raise exceptions in finally clauses
        }
    }

    public int Synchronize<K, N, O>(
        string taskName,
        Dictionary<K, N> newDictionary,
        Dictionary<K, O> oldDictionary,
        Func<K, N, bool>? createNew,
        Func<K, O, bool>? removeOld,
        Func<K, N, O, bool>? merge,
        bool changeState = true)
       where K : notnull
    {
        using (HeavyProfiler.Log(taskName))
        {
            HashSet<K> keys = new HashSet<K>();
            keys.UnionWith(oldDictionary.Keys);
            keys.UnionWith(newDictionary.Keys);

            var lastAction = this.currentSyncState.LastAction;
            int changes = 0;
            int taskPos = 0;
            foreach (var key in keys)
            {
                if (changeState)
                {
                    this.currentSyncState.CancellationToken.ThrowIfCancellationRequested();
                    this.currentSyncState.SetState(taskName, taskPos++, keys.Count);
                }
                var oldExists = oldDictionary.TryGetValue(key, out var oldVal);
                var newExists = newDictionary.TryGetValue(key, out var newVal);

                if (!oldExists)
                {
                    using (HeavyProfiler.Log(taskName + " CreateNew", () => key.ToString()!))
                        if (createNew?.Invoke(key, newVal!) == true)
                            changes++;
                }
                else if (!newExists)
                {
                    using (HeavyProfiler.Log(taskName + " RemoveOld", () => key.ToString()!))
                        if (removeOld?.Invoke(key, oldVal!) == true)
                            changes++;
                }
                else
                {
                    using (HeavyProfiler.Log(taskName + " Merge", () => key.ToString()!))
                        if (merge?.Invoke(key, newVal!, oldVal!) == true)
                            changes++;
                }
            }

            if (changeState)
                this.currentSyncState.SetState(lastAction);

            return changes;
        }
    }

    T CallService<T>(string serviceName, Func<Task<T>> callService)
    {
        this.currentSyncState.CancellationToken.ThrowIfCancellationRequested();
        var oldAction = this.currentSyncState.LastAction;
        try
        {
            this.currentSyncState.LastAction += $" ({serviceName})";

            using (HeavyProfiler.Log("TFSService", () => serviceName))
            {
                return callService().Result; //Async over sync
            }
        }
        finally
        {
            this.currentSyncState.LastAction = oldAction;
        }
    }


    private async Task<T> GetObjectByUrl<T>(string url)
    {
        using (HeavyProfiler.Log("GetObjectByUrl", () => typeof(T) + " " + url))
        using (HttpResponseMessage response = await client.GetAsync(url))
        {
            response.EnsureSuccessStatusCode();
            return await response.Content.ReadAsAsync<T>();
        }
    }

    public void SetAndRemoveLabels(TaskEntity task, LabelEntity? label, List<LabelEntity> billableLabels)
    {
        var workItemClient = connection.GetClient<WorkItemTrackingHttpClient>();

        var workItem = workItemClient.GetWorkItemAsync(task.TaskNumber, new[] { "System.Tags" }).Result;

        var tags = (workItem.Fields.TryGet("System.Tags")?.ToString() ?? "").SplitNoEmpty("; ").ToList();

        var toRemove = tags.Where(t => billableLabels.Any(b => b.Name == t)).ToList();
        var toAdd = label != null ? new[] { label.Name } : Array.Empty<string>();


        foreach (var r in toRemove)
        {
            workItem = workItemClient.UpdateWorkItemAsync(new JsonPatchDocument
            {
                new JsonPatchOperation
                {
                    Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Remove,
                    Path = "/fields/System.Tags/" + r,
                }
            }, task.TaskNumber).Result;
        }

        foreach (var r in toAdd)
        {
            workItem = workItemClient.UpdateWorkItemAsync(new JsonPatchDocument
            {
                new JsonPatchOperation
                {
                    Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Add,
                    Path = "/fields/System.Tags",
                    Value = r,
                }
            }, task.TaskNumber).Result;
        }

        var tags2 = (workItem.Fields.TryGet("System.Tags")?.ToString() ?? "").SplitNoEmpty("; ").ToList();

        if (tags2.Intersect(toRemove.Except(toAdd)).Any())
            throw new InvalidOperationException(tags2.Intersect(toRemove).ToString(", ") + " are still in the WorkItem!");


        if (toAdd.Except(tags2).Any())
            throw new InvalidOperationException(toAdd.Except(tags2).Any() + " was not added to the Work Item!");

    }

   
}

public static class DictionaryExtensions
{
    public static object? TryGet(this IDictionary<string, object> dictionary, string tag)
    {
        return dictionary.TryGetValue(tag, out var obj) ? obj : null;
    }
}
