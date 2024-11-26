using Meros.Project;
using Meros.Tasks;
using Microsoft.TeamFoundation.Build.WebApi;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Newtonsoft.Json.Serialization;
using Signum.Authorization;
using System.Globalization;
using System.Net.Http;
using System.Net.Http.Headers;

namespace Meros.Planning.WorkPackage;

public partial class WorkPackageJIRASynchronizer
{
    string baseURL = "";

    ProjectEntity project;
    HttpClient client = new HttpClient();

    public WPSyncConfigurationEntity config { get; private set; } = null!;

    public JiraProject jiraProject { get; private set; } = null!;

    public WorkPackageJIRASynchronizer(Lite<ProjectEntity> proj)
    {
        this.project = proj.Retrieve();

        this.baseURL = project.Mixin<ProjectTaskMixin>().SyncIntegration!.Url;

        var pat = Database.Query<AccessTokenEntity>().Where(a => (a.Project.Is(project) || a.Project == null) && a.AccessTokenType.Is(AccessTokenTask.JIRA)).OrderBy(a => a.Project == null ? 1 : 0).FirstOrDefault();

        if (pat == null)
            throw new ApplicationException($"No {typeof(AccessTokenEntity).NiceName()} found for user {UserEntity.Current} compatible with project {project}");

        var configuration = Database.Query<WPSyncConfigurationEntity>().Where(s => s.Project.Is(proj) || s.Project == null).OrderByDescending(s => s.Project).FirstOrDefault();
        if (configuration == null || configuration.JIRA == null)
            throw new ApplicationException(WorkPackageMessage.WorkPackageSyncConfigurationNotFoundOrJiraSettingIsEmpty.NiceToString());

        config = configuration;

        string credentials = string.Format("{0}:{1}", pat.Email, pat.PersonalAccessToken);
        byte[] byteCredentials = UTF8Encoding.UTF8.GetBytes(credentials);

        var base64authorization = Convert.ToBase64String(byteCredentials);

        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(byteCredentials));
        jiraProject = GetProject();
    }

    public async Task<List<JiraIssue>> GetIssues(DateOnly minDate, DateOnly maxDate)
    {
        List<JiraIssue> result = new List<JiraIssue>();

        int totalIssues = 0;
        int readIssues = -1;

        JiraIssueList issueList;

        while (totalIssues >= readIssues)
        {
            issueList = await GetJson<JiraIssueList>(baseURL + "/rest/api/2/search?jql=project='" + this.project.Mixin<ProjectTaskMixin>().SyncIntegration!.ProjectName
                + "' and updated >= " + minDate.AddDays(-1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)
                + " and updated <= " + maxDate.AddDays(1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) + "&startAt=" + readIssues + "&maxResults=100&fields=*all");

            result.AddRange(issueList.Issues);

            readIssues += 100;

            totalIssues = issueList.Total;
        }

        result = result.Distinct(ji => ji.Key).ToList();        

        return result;
    }


    public JiraProject GetProject()
    {
        List<JiraProject> projectList = GetJson<List<JiraProject>>(baseURL + "/rest/api/2/project").Result;
        var JiraProject = projectList.SingleEx(p => p.Name == this.project.Mixin<ProjectTaskMixin>().SyncIntegration!.ProjectName);
        return JiraProject;
    }

    public void CheckCustomFields()
    {
        CreateMetaResponse meta = GetJson<CreateMetaResponse>(baseURL + $"/rest/api/2/issue/createmeta?projectKeys={jiraProject.Key}&expand=projects.issuetypes.fields").Result;

        Enum.GetValues<WorkPackageType>().ToList().ForEach(type =>
        {
            var issueType = WorkPackageTypeToJiraIssueType(type);

            if (issueType.IsNullOrEmpty())
                return;

            var fields = meta.Projects.First().IssueTypes.First(it => it.Name == issueType).Fields.Keys;

            if (fields.None(f => f == config.JIRA!.WorkPackageIDField))
                throw new ApplicationException(WorkPackageMessage.JiraProjectSettingsErrorCustomField0InIssueType1NotFound.NiceToString("Work Package Id", issueType));

            if (fields.None(f => f == config.JIRA!.IsWorkPackageField))
                throw new ApplicationException(WorkPackageMessage.JiraProjectSettingsErrorCustomField0InIssueType1NotFound.NiceToString("Is Work Package", issueType));

            if (fields.None(f => f == config.JIRA!.PurposeField))
                throw new ApplicationException(WorkPackageMessage.JiraProjectSettingsErrorCustomField0InIssueType1NotFound.NiceToString("Purpose", issueType));

            if (fields.None(f => f == config.JIRA!.ProgressField))
                throw new ApplicationException(WorkPackageMessage.JiraProjectSettingsErrorCustomField0InIssueType1NotFound.NiceToString("Progress", issueType));

            if (fields.None(f => f == config.JIRA!.StartDateField))
                throw new ApplicationException(WorkPackageMessage.JiraProjectSettingsErrorCustomField0InIssueType1NotFound.NiceToString("Start Date", issueType));

            if (fields.None(f => f == config.JIRA!.EndDateField))
                throw new ApplicationException(WorkPackageMessage.JiraProjectSettingsErrorCustomField0InIssueType1NotFound.NiceToString("End Date", issueType));
        });
    }

    public string? WorkPackageTypeToJiraIssueType(WorkPackageType type)
    {
        var f = config.JIRA!.WPTypes.SingleEx(wpt => wpt.WorkPackageType == type);
        if (f == null)
            return null;
        return f.MappedTo;
    }

    public WorkPackageType JiraIssueTypeToWorkPackageType(string issueType)
    {
        return config.JIRA!.WPTypes.SingleEx(wpt => wpt.MappedTo == issueType).WorkPackageType;
    }

    public async Task<List<JiraField>> GetFields()
    {
        List<JiraField> fields = await GetJson<List<JiraField>>(baseURL + $"/rest/api/2/field");
        return fields;
    }

    public async Task<string> CreateIssue(JiraIssue issue)
    {
        var url = baseURL + "/rest/api/2/issue";
        var jsonSettings = new JsonSerializerSettings
        {
            ContractResolver = new ShouldSerializeContractResolver()
        };

        var content = new StringContent(JsonConvert.SerializeObject(issue, jsonSettings), Encoding.UTF8, "application/json");

        var response = await client.PostAsync(url, content);
        if (!response.IsSuccessStatusCode)
        {
            var errorResponse = await response.Content.ReadAsStringAsync();
            var jiraErrorResponse = JsonConvert.DeserializeObject<JiraErrorResponse>(errorResponse);
            throw new ApplicationException($"Error creating issue: {response.StatusCode}, {jiraErrorResponse}");
        }

        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadAsStringAsync();
        var createdIssue = JsonConvert.DeserializeObject<CreatedJiraIssue>(json)!;
        return createdIssue.Key;
    }

    public async Task UpdateIssue(JiraIssue issue)
    {
        var url = baseURL + $"/rest/api/2/issue/{issue.Key}";
        var content = new StringContent(JsonConvert.SerializeObject(issue), Encoding.UTF8, "application/json");

        var response = await client.PutAsync(url, content);
        if (!response.IsSuccessStatusCode)
        {
            var errorResponse = await response.Content.ReadAsStringAsync();
            var jiraErrorResponse = JsonConvert.DeserializeObject<JiraErrorResponse>(errorResponse);
            throw new ApplicationException($"Error updating issue: {response.StatusCode}, {jiraErrorResponse}");
        }
    }

    public async Task RankIssues(string issueToRank, string? rankBeforeIssue, string? rankAfterIssue)
    {
        var payload = new JObject
        {
            ["issues"] = new JArray(issueToRank),
            ["rankBeforeIssue"] = rankBeforeIssue,
            ["rankAfterIssue"] = rankAfterIssue
        };

        var content = new StringContent(payload.ToString(), Encoding.UTF8, "application/json");
        var response = await client.PutAsync(baseURL + "/rest/agile/1.0/issue/rank", content);

        if (!response.IsSuccessStatusCode)
        {
            var responseContent = await response.Content.ReadAsStringAsync();
            throw new ApplicationException($"Error ranking issue: {response.StatusCode}, {responseContent}");
        }
    }

    public async Task DeleteIssue(string issueKey)
    {

        var response = await client.DeleteAsync(baseURL + $"/rest/api/2/issue/{issueKey}");

        if (!response.IsSuccessStatusCode)
        {
            var responseContent = await response.Content.ReadAsStringAsync();
            throw new ApplicationException($"Error deleting issue: {response.StatusCode}, {responseContent}");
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

public class ShouldSerializeContractResolver : DefaultContractResolver
{
    protected override JsonProperty CreateProperty(MemberInfo member, MemberSerialization memberSerialization)
    {
        var property = base.CreateProperty(member, memberSerialization);

        if (property.PropertyName == "updated")
        {
            property.ShouldSerialize = instance => false;
        }

        return property;
    }
}

#pragma warning disable CS8618 // Das Non-Nullable-Feld ist nicht initialisiert. Deklarieren Sie das Feld ggf. als "Nullable".

public class JiraErrorResponse
{
    [JsonProperty("errorMessages")]
    public List<string> ErrorMessages { get; set; }

    [JsonProperty("errors")]
    public Dictionary<string, string> Errors { get; set; }
}

public class JiraIssueList
{
    public int Total { get; set; }
    public List<JiraIssue> Issues { get; set; } = new List<JiraIssue>();
}

public class CreatedJiraIssue
{
    public string Id { get; set; } = null!;

    public string Key { set; get; } = null!;

    public override string ToString() => $"{Id} {Key}";
}

public class JiraIssue
{
    [JsonProperty("key")]
    public string? Key { get; set; }

    [JsonProperty("fields")]
    public JObject Fields { get; set; }
}

public class CreateMetaResponse
{
    public List<CreateMetaProject> Projects { get; set; } = [];
}

public class CreateMetaProject
{
    public List<CreatMetaIssueType> IssueTypes { get; set; } = [];
}

public class CreatMetaIssueType
{
    public string Name { get; set; }
    public Dictionary<string, CreateMetaField> Fields { get; set; }
}

public class CreateMetaField
{
    public string FieldId { get; set; }
    public string Name { get; set; }
    public bool Custom { get; set; }
}

public class JiraField
{
    public string Id { get; set; }
    public string Name { get; set; }
    public bool Custom { get; set; }
}
