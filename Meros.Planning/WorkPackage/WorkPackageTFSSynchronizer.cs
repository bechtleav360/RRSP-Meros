using Signum.Authorization;
using System.Net.Http;
using System.Net.Http.Headers;
using Microsoft.VisualStudio.Services.WebApi;
using Microsoft.VisualStudio.Services.Common;
using Microsoft.TeamFoundation.WorkItemTracking.WebApi;
using Microsoft.VisualStudio.Services.WebApi.Patch.Json;
using Meros.Project;
using Meros.Tasks;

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

    private async Task<T> GetObjectByUrl<T>(string url)
    {
        using (HeavyProfiler.Log("GetObjectByUrl", () => typeof(T) + " " + url))
        using (HttpResponseMessage response = await client.GetAsync(url))
        {
            response.EnsureSuccessStatusCode();
            return await response.Content.ReadAsAsync<T>();
        }
    }
}

public static class DictionaryExtensions
{
    public static object? TryGet(this IDictionary<string, object> dictionary, string tag)
    {
        return dictionary.TryGetValue(tag, out var obj) ? obj : null;
    }
}
