using Meros.Project;
using Newtonsoft.Json;
using Signum.Authorization;
using System.Net.Http;
using System.Net.Http.Headers;

namespace Meros.Tasks;

public partial class JIRASynchronizer
{
    string baseURL = "";

    ProjectEntity project;
    SyncState currentSyncState = null!;
    HttpClient client = new HttpClient();
    string Domain = "";

    public JiraProject JiraProject { get; private set; } = null!;

    public JIRASynchronizer(Lite<ProjectEntity> proj)
    {
        this.project = proj.Retrieve();

        this.baseURL = project.Mixin<DomainSynchronizationMixin>().SyncIntegration!.Url;
        this.Domain = project.Mixin<DomainSynchronizationMixin>().SyncIntegration!.Domain ?? "bechtle.com";

        this.currentSyncState = new SyncState();

        var pat = Database.Query<AccessTokenEntity>().Where(a => (a.Project.Is(project) || a.Project == null) && a.AccessTokenType.Is(AccessTokenTask.JIRA)).OrderBy(a => a.Project == null ? 1 : 0).FirstOrDefault();

        if (pat == null)
            throw new ApplicationException($"No {typeof(AccessTokenEntity).NiceName()} found for user {UserEntity.Current} compatible with project {project}");

        string credentials = string.Format("{0}:{1}", pat.Email, pat.PersonalAccessToken);
        byte[] byteCredentials = UTF8Encoding.UTF8.GetBytes(credentials);

        var base64authorization = Convert.ToBase64String(byteCredentials);

        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(byteCredentials));
    }

    public int SyncJIRA(DateOnly minDate, DateOnly maxDate)
    {
        this.currentSyncState = new SyncState();
        if (!SynchronizationLogic.CurrentSyncs.TryAdd(this.project.ToLite(), this.currentSyncState))
        {
            throw new InvalidOperationException("Already Synchronizing");
        }

        try
        {
            List<JiraProject> projectList = GetJson<List<JiraProject>>(baseURL + "/rest/api/2/project").Result;
            this.JiraProject = projectList.SingleEx(p => p.Name == this.project.Mixin<DomainSynchronizationMixin>().SyncIntegration!.ProjectName);

            var result = 0;
            result += SyncMembers();
            result += SyncBoards();
            result += SyncIssues(minDate, maxDate);
            return result;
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
        int changes = 0;
        using (HeavyProfiler.Log(taskName))
        {
            HashSet<K> keys = new HashSet<K>();
            keys.UnionWith(oldDictionary.Keys);
            keys.UnionWith(newDictionary.Keys);

            var lastAction = this.currentSyncState.LastAction;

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


    private async Task<T> GetJson<T>(string url)
    {
        var response = await client.GetAsync(url);

        var contents = await response.Content.ReadAsStringAsync();

        T jsonObject = JsonConvert.DeserializeObject<T>(contents)!;

        return jsonObject;
    }
}
