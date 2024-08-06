using Signum.Authorization;
using System.Net.Http;
using System.Net.Http.Headers;
using Microsoft.VisualStudio.Services.WebApi;
using Microsoft.VisualStudio.Services.Common;
using Microsoft.TeamFoundation.WorkItemTracking.WebApi;
using Microsoft.VisualStudio.Services.WebApi.Patch.Json;
using Meros.Project;
using Meros.Tasks;
using Microsoft.TeamFoundation.WorkItemTracking.WebApi.Models;
using System.Globalization;
using Aspose.Pdf.Forms;
using DocumentFormat.OpenXml.Drawing.Diagrams;

namespace Meros.Planning.WorkPackage;



public partial class WorkPackageTFSSynchronizer
{

    static readonly string[] achievedDoneStates = new string[] { "Closed", "Done" };
    static readonly string[] achievedUndoneStates = new string[] { "Removed", "Inactive" };

    HttpClient client;

    public WPSyncConfigurationEntity config { get; private set; } = null!;
    string projectName = null!;

    ProjectEntity project;
    VssConnection connection;

    public WorkPackageTFSSynchronizer(Lite<ProjectEntity> proj)
    {
        this.project = proj.Retrieve();

        if (project.Mixin<ProjectTaskMixin>().SyncIntegration == null)
            throw new ApplicationException($"Project {project} has not {ModifiableEntity.NicePropertyName(() => project.Mixin<ProjectTaskMixin>().SyncIntegration)} set");

        projectName = project.Mixin<ProjectTaskMixin>().SyncIntegration!.ProjectName;

        var configuration = Database.Query<WPSyncConfigurationEntity>().Where(s => s.Project.Is(proj) || s.Project == null).OrderByDescending(s => s.Project).FirstOrDefault();
        if (configuration == null || configuration.TFS == null)
            throw new ApplicationException(WorkPackageMessage.WorkPackageSyncConfigurationNotFoundOrTFSSettingIsEmpty.NiceToString());

        config = configuration;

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

    public void CheckCustomFields()
    {
        WorkItemTrackingHttpClient client = connection!.GetClient<WorkItemTrackingHttpClient>();


        Enum.GetValues<WorkPackageType>().ToList().ForEach(type =>
        {
            
            var workItemType = WorkPackageTypeToTFSWorkItemType(type);

            if (workItemType == null)
                return;

            var tfsConfig = config.TFS!;          

            List<WorkItemTypeFieldWithReferences> fields = client.GetWorkItemTypeFieldsWithReferencesAsync(projectName, workItemType).Result;

            if (fields.None(f => f.ReferenceName == tfsConfig.WorkPackageIDField))
                throw new ApplicationException(WorkPackageMessage.TFSProjectSettingsErrorCustomField0InWorkItemType1NotFound.NiceToString("Work Package Id", workItemType));

            if (fields.None(f => f.ReferenceName == tfsConfig.IsWorkPackageField))
                throw new ApplicationException(WorkPackageMessage.TFSProjectSettingsErrorCustomField0InWorkItemType1NotFound.NiceToString("Is Work Package", workItemType));

            if (fields.None(f => f.ReferenceName == tfsConfig.PurposeField))
                throw new ApplicationException(WorkPackageMessage.TFSProjectSettingsErrorCustomField0InWorkItemType1NotFound.NiceToString("Purpose", workItemType));

            if (fields.None(f => f.ReferenceName == tfsConfig.ProgressField))
                throw new ApplicationException(WorkPackageMessage.TFSProjectSettingsErrorCustomField0InWorkItemType1NotFound.NiceToString("Progress", workItemType));

            if (fields.None(f => f.ReferenceName == tfsConfig.StartDateField))
                throw new ApplicationException(WorkPackageMessage.TFSProjectSettingsErrorCustomField0InWorkItemType1NotFound.NiceToString("Start Date", workItemType));

            if (fields.None(f => f.ReferenceName == tfsConfig.EndDateField))
                throw new ApplicationException(WorkPackageMessage.TFSProjectSettingsErrorCustomField0InWorkItemType1NotFound.NiceToString("End Date", workItemType));
        });
    }


    public List<WorkItem> GetAllWorkItems(DateOnly minDate, DateOnly maxDate)
    {
        WorkItemTrackingHttpClient client = connection!.GetClient<WorkItemTrackingHttpClient>();

        Wiql wiql = new Wiql()
        {
            Query = "SELECT [State], [Title], [Tags] " +
                    "FROM WorkItems " +
                    "WHERE [System.TeamProject] = '" + project.Mixin<ProjectTaskMixin>().SyncIntegration!.ProjectName + "' " +
                    $"AND [System.ChangedDate] >= '{minDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)}' " +
                    $"AND [System.ChangedDate] <= '{maxDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)}' " +
            "ORDER BY [State] Asc, [Changed Date] Desc"
        };

        var queryResult = client.QueryByWiqlAsync(wiql).Result;

        if (!queryResult.WorkItems.Any())
            return new List<WorkItem>();

        var groups = queryResult.WorkItems.Select(wi => wi.Id).Chunk(200).ToList();
        int pos = 0;
        List<WorkItem> workItems = new List<WorkItem>();
        foreach (var gr in groups)
        {
            workItems.AddRange(client.GetWorkItemsAsync(gr, null, queryResult.AsOf, WorkItemExpand.All).Result);
        }
        return workItems;
    }

    public async Task<WorkItem> CreateWorkItemAsync(WorkItemData workItemData)
    {
        WorkItemTrackingHttpClient client = connection!.GetClient<WorkItemTrackingHttpClient>();

        var patchDocument = new JsonPatchDocument();
        patchDocument.Add(new JsonPatchOperation
        {
            Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Add,
            Path = "/fields/System.Title",
            Value = workItemData.Title
        });
        patchDocument.Add(new JsonPatchOperation
        {
            Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Add,
            Path = "/fields/System.Description",
            Value = workItemData.Description
        });

        foreach (var customField in workItemData.CustomFields)
        {
            patchDocument.Add(new JsonPatchOperation
            {
                Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Add,
                Path = $"/fields/{customField.Key}",
                Value = customField.Value
            });
        }

        WorkItem result = await client.CreateWorkItemAsync(patchDocument, projectName, workItemData.WorkItemType);
        if (workItemData.ParentId.HasText())
        {
            var relation = new WorkItemRelation
            {
                Rel = "System.LinkTypes.Hierarchy-Reverse",
                Url = client.BaseAddress + $"{projectName}/_apis/wit/workItems/{workItemData.ParentId}"
            };
            patchDocument = new JsonPatchDocument
                {
                    new JsonPatchOperation
                    {
                        Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Add,
                        Path = "/relations/-",
                        Value = relation
                    }
                };
            await client.UpdateWorkItemAsync(patchDocument, result.Id!.Value);
        }
        return result;
    }

    public async Task<WorkItem> UpdateWorkItemAsync(WorkItemData workItemData, WorkItem workItem)
    {
        WorkItemTrackingHttpClient client = connection!.GetClient<WorkItemTrackingHttpClient>();

        var patchDocument = new JsonPatchDocument();
        patchDocument.Add(new JsonPatchOperation
        {
            Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Add,
            Path = "/fields/System.Title",
            Value = workItemData.Title
        });
        patchDocument.Add(new JsonPatchOperation
        {
            Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Add,
            Path = "/fields/System.Description",
            Value = workItemData.Description
        });

        foreach (var customField in workItemData.CustomFields)
        {
            patchDocument.Add(new JsonPatchOperation
            {
                Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Add,
                Path = $"/fields/{customField.Key}",
                Value = customField.Value
            });
        }

        WorkItem result = await client.UpdateWorkItemAsync(patchDocument, workItemData.Id!.Value);
        
        foreach (var relation in workItem.Relations)
        {
            if (relation.Rel == "System.LinkTypes.Hierarchy-Reverse")
            {
                patchDocument.Add(new Microsoft.VisualStudio.Services.WebApi.Patch.Json.JsonPatchOperation
                {
                    Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Remove,
                    Path = $"/relations/{workItem.Relations.IndexOf(relation)}"
                });
            }
        }

        if (workItemData.ParentId.HasText())
        {
            var newParent = new WorkItemRelation
            {
                Rel = "System.LinkTypes.Hierarchy-Reverse",
                Url = client.BaseAddress + $"{projectName}/_apis/wit/workItems/{workItemData.ParentId}"
            };
            patchDocument = new JsonPatchDocument
                {
                    new JsonPatchOperation
                    {
                        Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Add,
                        Path = "/relations/-",
                        Value = newParent
                    }
                };
        }
        await client.UpdateWorkItemAsync(patchDocument, result.Id!.Value);
        return result;
    }

    public async Task<WorkItem> UpdateWorkItemWorkPackageIdAsync(WorkItem workItem, string workPackageId)
    {
        WorkItemTrackingHttpClient client = connection!.GetClient<WorkItemTrackingHttpClient>();

        var patchDocument = new JsonPatchDocument();

        patchDocument.Add(new JsonPatchOperation
        {
            Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Add,
            Path = $"/fields/{config.TFS!.WorkPackageIDField}",
            Value = workPackageId
        });

        WorkItem result = await client.UpdateWorkItemAsync(patchDocument, workItem.Id!.Value);

        return result;
    }

    public async Task UpdateWorkItemPositionAsync(int workItemId, int newOrderValue)
    {
        WorkItemTrackingHttpClient client = connection!.GetClient<WorkItemTrackingHttpClient>();

        var patchDocument = new JsonPatchDocument
            {
                new JsonPatchOperation
                {
                    Operation = Microsoft.VisualStudio.Services.WebApi.Patch.Operation.Add,
                    Path = "/fields/Microsoft.VSTS.Common.StackRank",
                    Value = newOrderValue
                }
            };

        WorkItem result = await client.UpdateWorkItemAsync(patchDocument, workItemId);
    }

    public async Task DeleteWorkItemAsync(int workItemId)
    {
        WorkItemTrackingHttpClient client = connection!.GetClient<WorkItemTrackingHttpClient>();
        await client.DeleteWorkItemAsync(workItemId);
    }

    public string? WorkPackageTypeToTFSWorkItemType(WorkPackageType type)
    {
        var f = config.TFS!.WPTypes.SingleEx(wpt => wpt.WorkPackageType == type);
        if (f.IsNotMapped)
            return null;
        return f.MappedTo;
    }

    public WorkPackageType TFSWorkItemTypeToWorkPackageType(string workItemType)
    {
        return config.TFS!.WPTypes.SingleEx(wpt => wpt.MappedTo == workItemType).WorkPackageType;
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

public class WorkItemData
{
    public int? Id { get; set; }
    public string Title { get; set; }
    public string Description { get; set; }
    public string WorkItemType { get; set; }
    public string? ParentId { get; set; }
    public Dictionary<string, object> CustomFields { get; set; } = new Dictionary<string, object>();
}
