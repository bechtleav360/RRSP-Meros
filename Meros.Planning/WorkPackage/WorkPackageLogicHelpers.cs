
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;
using Meros.Planning.PSC;
using Meros.Project;
using Meros.Tasks;
using Microsoft.VisualStudio.Services.WebApi;
using Newtonsoft.Json.Linq;
using Signum.Excel;
using Signum.Utilities.DataStructures;
using Signum.Utilities.Reflection;
using Signum.Utilities.Synchronization;
using Signum.Word;
using System.Collections.Frozen;
using System.IO;
using System.Text.RegularExpressions;
using SpreadSheet = DocumentFormat.OpenXml.Spreadsheet;

namespace Meros.Planning.WorkPackage;

static class WorkPackageLogicHelpers
{
    public static byte[] CreateExcel(Lite<ProjectPlanEntity> projectPlan)
    {
        ExcelPermission.PlainExcel.AssertAuthorized();

        using (MemoryStream stream = new MemoryStream())
        {
            using (SpreadsheetDocument document = SpreadsheetDocument.Create(stream, DocumentFormat.OpenXml.SpreadsheetDocumentType.Workbook))
            {
                WorkbookPart workbookPart = document.AddWorkbookPart();
                workbookPart.Workbook = new SpreadSheet.Workbook();
                Sheets sheets = workbookPart.Workbook.AppendChild(new Sheets());

                // Adding style
                WorkbookStylesPart stylePart = workbookPart.AddNewPart<WorkbookStylesPart>();
                stylePart.Stylesheet = PSCLogic.GenerateStylesheet();
                stylePart.Stylesheet.Save();

                WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
                worksheetPart.Worksheet = new Worksheet();
                SetColumnWidths(worksheetPart.Worksheet, new Dictionary<int, double> {
                    { 1, 10 },
                    { 2, 50 },
                    { 3, 10 },
                    { 4, 10 },
                    { 5, 50 },
                    { 6, 50 },
                    { 7, 10 },
                    { 8, 10 },
                    { 9, 50 },
                    { 10, 10 },
                    { 11, 10 },
                    { 12, 10 },
                    { 13, 50 },
                    { 14, 50 },
                    { 15, 50 },
                });

                Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = typeof(ProjectWorkPackageEntity).NicePluralName() };
                sheets.Append(newSheet);

                SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

                // header
                var hRow = new DocumentFormat.OpenXml.Spreadsheet.Row();
                List<DocumentFormat.OpenXml.Spreadsheet.Cell> cells =
                [
                    PSCLogic.ConstructCell("Id", CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Title).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.StartDate).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.EndDate).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Prerequisites).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Description).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Progress).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Status).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Purpose).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell($"{ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.MinimumEffort).NiceName()} ({ProjectMessage.PD.NiceToString()})", CellValues.String, 2),
                    PSCLogic.ConstructCell($"{ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.RiskDrivenEffort).NiceName()} ({ProjectMessage.PD.NiceToString()})", CellValues.String, 2),
                    PSCLogic.ConstructCell($"{ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.PlannedEffort).NiceName()} ({ProjectMessage.PD.NiceToString()})", CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Requirements).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Deliverables).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Risks).NiceName(), CellValues.String, 2),
                ];
                hRow.Append(cells);

                sheetData.AppendChild(hRow);

                // data rows
                var nodes = Database.Query<ProjectWorkPackageEntity>().Where(wp => wp.ProjectPlan.Is(projectPlan)).OrderBy(wp => wp.Route).ToList();
                foreach (var node in nodes)
                {
                    var row = new DocumentFormat.OpenXml.Spreadsheet.Row();
                    List<DocumentFormat.OpenXml.Spreadsheet.Cell> rowCells =
                        [
                            PSCLogic.ConstructCell(node.RouteId!, CellValues.String, 6),
                            PSCLogic.ConstructCell(node.Title, CellValues.String, 5),
                            PSCLogic.ConstructCell(node.StartDate?.ToShortDateString() ?? "", CellValues.String, 1),
                            PSCLogic.ConstructCell(node.EndDate?.ToShortDateString() ?? "", CellValues.String, 1),
                            PSCLogic.ConstructCell(node.Prerequisites.ToString("\n") ?? "", CellValues.String, 5),
                            PSCLogic.ConstructCell(PSCLogic.ConvertHtmlToPlainText(node.Description ?? ""), CellValues.String, 5),
                            PSCLogic.ConstructCell(node.Progress.ToString("p0"), CellValues.String, 1),
                            PSCLogic.ConstructCell(node.Status.NiceToString(), CellValues.String, 1),
                            PSCLogic.ConstructCell(PSCLogic.ConvertHtmlToPlainText(node.Purpose ?? ""), CellValues.String, 5),
                            PSCLogic.ConstructCell(node.MinimumEffort?.ToString() ?? "", CellValues.String, 1),
                            PSCLogic.ConstructCell(node.RiskDrivenEffort?.ToString() ?? "", CellValues.String, 1),
                            PSCLogic.ConstructCell(node.PlannedEffort?.ToString() ?? "", CellValues.String, 1),
                            PSCLogic.ConstructCell(node.Requirements.ToString("\n") ?? "", CellValues.String, 5),
                            PSCLogic.ConstructCell(node.Deliverables.ToString("\n") ?? "", CellValues.String, 5),
                            PSCLogic.ConstructCell(node.Risks.ToString("\n") ?? "", CellValues.String, 5),
                        ];

                    row.Append(rowCells);

                    sheetData.AppendChild(row);
                }
                worksheetPart.Worksheet.Save();

                workbookPart.Workbook.Save();
            }
            return stream.ToArray();
        }
    }
    
    public static List<string> ExtractRouteIds(string prerequisitesString)
    {
        if (string.IsNullOrWhiteSpace(prerequisitesString))
            return new List<string>();
        
        string idPattern = @"\b\d+(?:\.\d+)*\b";

        var regex = new Regex(idPattern, RegexOptions.Compiled);
        var matches = regex.Matches(prerequisitesString);

        var uniqueRouteIds = new List<string>();
        var seen = new HashSet<string>();

        foreach (Match match in matches)
        {
            string routeId = match.Value;
            if (!seen.Contains(routeId))
            {
                seen.Add(routeId);
                uniqueRouteIds.Add(routeId);
            }
        }

        return uniqueRouteIds;
    }

    public static WorkPackageSyncModel GetConflicts(Lite<ProjectEntity> prj)
    {
        var syncConfig = Database.Query<WPSyncConfigurationEntity>().Where(c => c.Project.Is(prj)).SingleOrDefault() ?? throw new InvalidOperationException(WorkPackageMessage.WorkPackageSyncConfigurationNotFound.NiceToString());

        ProjectEntity project = prj.RetrieveFromCache();
        var projectName = project.Mixin<ProjectTaskMixin>().SyncIntegration?.ProjectName;

        if (projectName.IsNullOrEmpty())
            throw new InvalidOperationException(ValidationMessage._0IsNotSet.NiceToString(ModifiableEntity.NicePropertyName(() => project.Mixin<ProjectTaskMixin>().SyncIntegration)));

        var lastSync = Database.Query<WorkPackageSyncEntity>().Where(s => s.Project.Is(prj)).OrderByDescending(s => s.SyncTime).FirstOrDefault()?.SyncTime ?? Clock.Now.AddYears(-1);


        var workPackages = Database.Query<ProjectWorkPackageEntity>().Where(wp => wp.ProjectPlan.Is(syncConfig.ProjectPlan)).OrderBy(wp => wp.RouteId).ToList();

        var syncType = project.Mixin<ProjectTaskMixin>().SyncIntegration!.SynchronizationType;

        var model = new WorkPackageSyncModel { StartTime = DateTime.Now.ToUniversalTime(), LastSyncTime = lastSync, SyncType = syncType };

        if (syncType == ProjectSynchronizationType.JIRA || syncType == ProjectSynchronizationType.TFS || syncType == ProjectSynchronizationType.GITLAB)
            ValidateWorkPackagesForSync(workPackages, syncType, syncConfig);
        else
            throw new ApplicationException($"Unsupported Sync Type: {syncType}");

        var wpByIssue = workPackages.Where(wp => wp.IssueKey.HasText()).ToDictionaryEx(wp => wp.IssueKey!);

        if (syncType == ProjectSynchronizationType.JIRA)
        {
            WorkPackageJIRASynchronizer sync = new WorkPackageJIRASynchronizer(prj, syncConfig);
            sync.CheckCustomFields();

            var issueByKey = sync.GetIssues(lastSync.ToDateOnly(), Clock.Today).Result.ToFrozenDictionary(i => i.Key!);
            var conflicts = workPackages.Where(wp => wp.IssueKey.HasText() && wp.LastOperationLog() != null && wp.LastOperationLog()!.Start > lastSync && issueByKey.ContainsKey(wp.IssueKey!)).ToList();

            model.Conflicts = conflicts.Select(wp => new WPSyncConflictEmbedded
            {
                WorkPackage = wp.ToLite(),
                WPUpdatedOn = wp.LastOperationLog()!.Start,
                IssueKey = wp.IssueKey!,
                IssueUpdatedOn = DateTime.Parse(issueByKey.GetOrThrow(wp.IssueKey!).Fields["updated"]!.ToString()!),
                Source = wp.LastOperationLog()!.Start > DateTime.Parse(issueByKey.GetOrThrow(wp.IssueKey!).Fields["updated"]!.ToString()!) ? SyncSource.Agile360 : SyncSource.JIRA,
            }).ToMList();
        }
        else if (syncType == ProjectSynchronizationType.TFS)
        {
            WorkPackageTFSSynchronizer sync = new WorkPackageTFSSynchronizer(prj, syncConfig);

            sync.CheckCustomFields();

            var workItemsByKey = sync.GetAllWorkItems(lastSync.ToDateOnly(), Clock.Today).ToFrozenDictionary(i => i.Id.ToString()!);
            var conflicts = workPackages.Where(wp => wp.IssueKey.HasText() && wp.LastOperationLog() != null && wp.LastOperationLog()!.Start > lastSync && workItemsByKey.ContainsKey(wp.IssueKey!)).ToList();

            model.Conflicts = conflicts.Select(wp => new WPSyncConflictEmbedded
            {
                WorkPackage = wp.ToLite(),
                WPUpdatedOn = wp.LastOperationLog()!.Start,
                IssueKey = wp.IssueKey!,
                IssueUpdatedOn = DateTime.Parse(workItemsByKey.GetOrThrow(wp.IssueKey!).Fields["System.ChangedDate"]!.ToString()!),
                Source = wp.LastOperationLog()!.Start > DateTime.Parse(workItemsByKey.GetOrThrow(wp.IssueKey!).Fields["System.ChangedDate"]!.ToString()!) ? SyncSource.Agile360 : SyncSource.TFS,
            }).ToMList();
        }

        return model;
    }

    class WorkPackageImportDto
    {
        public int RowNumber { get; set; }
        public string? RouteId { get; set; }
        public string? Title { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public string? Description { get; set; }
        public List<string> Prerequisites { get; set; } = [];
    }

    public static WorkPackageImportResultModel ImportFromExcel(WorkPackageImportModel model)
    {
        WorkPackageImportResultModel result = new();

        using (var ms = new MemoryStream(model.File.BinaryFile))
        using (var document = SpreadsheetDocument.Open(ms, false))
        {
            WorkbookPart workbookPart = document.WorkbookPart!;

            WorksheetPart wsPart = document.GetWorksheetPartBySheetName(typeof(ProjectWorkPackageEntity).NicePluralName());

            var data = wsPart.Worksheet.Descendants<SpreadSheet.SheetData>().Single();

            var rows = data.Descendants<SpreadSheet.Row>().ToList();
            if (rows.Count < 2)
            {
                result.ImportedCount = 0;
                result.ErrorCount = 0;
                return result;
            }

            var workPackages = Database.Query<ProjectWorkPackageEntity>().Where(n => n.ProjectPlan.Is(model.ProjectPlan)).ToDictionary(a => a.RouteId!);

            List<WorkPackageImportDto> ImportedList = [];

            for (int i = 2; i <= rows.Count; i++)
            {
                var idCell = wsPart.CellByAddress($"A{i}");
                var titleCell = wsPart.CellByAddress($"B{i}");
                var startCell = wsPart.CellByAddress($"C{i}");
                var endCell = wsPart.CellByAddress($"D{i}");
                var prerequisitesCell = wsPart.CellByAddress($"E{i}");
                var descriptionCell = wsPart.CellByAddress($"F{i}");

                WorkPackageImportDto item = new WorkPackageImportDto { RowNumber = i };

                item.RouteId = idCell != null ? document.GetCellValue(idCell)?.Trim().Trim('.') : null;
                item.Title = titleCell != null ? document.GetCellValue(titleCell)?.Trim() : null;
                item.Description = descriptionCell == null ? null : document.GetCellValue(descriptionCell)?.Trim();

                if (startCell != null)
                {
                    var sd = document.GetCellValue(startCell);
                    if(!sd.IsNullOrEmpty())
                        item.StartDate = TryImportDate(sd);
                }

                if (endCell != null)
                {
                    var ed = document.GetCellValue(endCell);
                    if (!ed.IsNullOrEmpty())
                        item.EndDate = TryImportDate(ed);
                }

                if (prerequisitesCell != null)
                    item.Prerequisites = ExtractRouteIds(document.GetCellValue(prerequisitesCell)!.Trim());

                if(!item.RouteId.IsNullOrEmpty())
                    ImportedList.Add(item);
            }

            foreach (var dto in ImportedList)
            {
                if (dto.RouteId!.Contains('.'))
                {
                    var parentId = dto.RouteId.BeforeLast(".");
                    var inDB = workPackages.ContainsKey(parentId + ".");
                    var inExcel = ImportedList.Any(l => l.RouteId == parentId);
                    if (!inDB && !inExcel)
                        AddError(result, WorkPackageMessage.Row0ParentWorkPackageOfId1NotFound.NiceToString(dto.RowNumber, dto.RouteId));
                }

                var prevRouteId = WorkPackageLogicHelpers.PreviousRoutId(dto.RouteId);
                if (prevRouteId != null)
                {
                    var inDB = workPackages.ContainsKey(prevRouteId + ".");
                    var inExcel = ImportedList.Any(l => l.RowNumber < dto.RowNumber && l.RouteId == prevRouteId);
                    if (!inDB && !inExcel)
                        AddError(result, WorkPackageMessage.Row0PreviousNodeOf1NotFound.NiceToString(dto.RowNumber, dto.RouteId));
                }

                if (dto.Title.IsNullOrEmpty())
                    AddError(result, WorkPackageMessage.Row01IsNotSet.NiceToString(dto.RowNumber, ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Title).NiceName()));

                if (dto.Prerequisites.Count > 0)
                {
                    foreach (var wp in dto.Prerequisites)
                    {
                        var inDB = workPackages.GetValueOrDefault(wp.Trim('.') + ".");
                        var inExcel = ImportedList.SingleOrDefault(l => l.RowNumber < dto.RowNumber && l.RouteId == wp);
                        if (inDB == null && inExcel == null)
                            AddError(result, WorkPackageMessage.Row0PrerequisiteNodeWithId1NotFound.NiceToString(dto.RowNumber, wp));
                    }
                }
            }

            if (result.ErrorCount > 0)
                return result;

            using (var tr = new Transaction())
            {
                var isNew = false;
                foreach (var dto in ImportedList)
                {
                    var node = workPackages.GetValueOrDefault(dto.RouteId + ".");
                    if (node != null)
                    {
                        node.Title = dto.Title!;
                        node.StartDate = dto.StartDate;
                        node.EndDate = dto.EndDate;
                        if(node.StartDate.HasValue && node.EndDate.HasValue)
                            node.EffectiveDuration = WorkPackageLogic.WorkingDaysBetween(node.StartDate!.Value, node.EndDate!.Value);
                        node.Description = dto.Description;
                        node.Prerequisites.Clear();
                        node.Prerequisites = dto.Prerequisites.Select(i => workPackages.GetValueOrDefault(i.Trim('.') + '.')!.ToLite()).ToMList();
                    }
                    else
                    {
                        Lite<ProjectWorkPackageEntity>? parent = dto.RouteId!.Contains('.') ? workPackages.GetValueOrDefault(dto.RouteId.BeforeLast(".") + ".")?.ToLite() : null;
                        
                        node = new ProjectWorkPackageEntity
                        {
                            ProjectPlan = model.ProjectPlan,
                            Parent = parent,
                            Title = dto.Title!,
                            StartDate = dto.StartDate,
                            EndDate = dto.EndDate,
                            Description = dto.Description,
                            Prerequisites = dto.Prerequisites.Select(i => workPackages.GetValueOrDefault(i.Trim('.') + '.')!.ToLite()).ToMList()
                        }.SetRoute();
                        isNew = true;
                    }

                    using (OperationLogic.AllowSave<ProjectWorkPackageEntity>())
                        node.Save();
                    if (isNew)
                        workPackages.Add(node.RouteId!, node);
                    isNew = false;
                    result.ImportedCount++;
                }

                if (result.ImportedCount > 0)
                {
                    var hubKey = $"ProjectPlan{model.ProjectPlan.Id}";
                    var pd = (Dictionary<string, List<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, List<string>>());
                    if (!pd.ContainsKey(hubKey))
                        pd.Add(hubKey, []);
                }

                tr.Commit();
            }

            return result;
        }


    }

    public static DateTime? TryImportDate(string str)
    {
        string[] formats = {
            "dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd",
            "dd.MM.yyyy", "d-M-yyyy", "M/d/yyyy",
            "yyyy/MM/dd", "dd MMM yyyy"
        };

        if (DateTime.TryParseExact(str, formats,
            System.Globalization.CultureInfo.InvariantCulture,
            System.Globalization.DateTimeStyles.None,
            out DateTime exactDate))
            return DateTime.SpecifyKind(exactDate, DateTimeKind.Utc);
        return null;
    }

    public static void AddError(WorkPackageImportResultModel result, string error)
    {
        result.ErrorCount++;
        result.Errors.Add(error);
    }

    public static string? PreviousRoutId(string inputStr)
    {
        var lastNumber = inputStr.Split('.').Last().ToInt();

        if (lastNumber > 1 && inputStr.Contains("."))
            return $"{inputStr.BeforeLast(".")}.{lastNumber - 1}";

        if (lastNumber > 1)
            return (lastNumber - 1).ToString();

        return null;
    }

    private static void SetColumnWidths(Worksheet worksheet, Dictionary<int, double> columnWidths)
    {
        DocumentFormat.OpenXml.Spreadsheet.Columns columns = new DocumentFormat.OpenXml.Spreadsheet.Columns();

        foreach (var columnWidth in columnWidths)
        {
            DocumentFormat.OpenXml.Spreadsheet.Column column = new DocumentFormat.OpenXml.Spreadsheet.Column() { Min = (uint)columnWidth.Key, Max = (uint)columnWidth.Key, Width = columnWidth.Value, CustomWidth = true };
            columns.Append(column);
        }

        worksheet.Append(columns);
    }

    public static void SyncWorkPackages(ProjectEntity e, object?[]? args)
    {
        var projectName = e.Mixin<ProjectTaskMixin>().SyncIntegration?.ProjectName;

        var syncType = e.Mixin<ProjectTaskMixin>().SyncIntegration?.SynchronizationType;
        if (syncType != ProjectSynchronizationType.JIRA && syncType != ProjectSynchronizationType.TFS && syncType != ProjectSynchronizationType.GITLAB)
            throw new ApplicationException($"Unsupported Sync Type: {syncType}");

        var syncConfig = Database.Query<WPSyncConfigurationEntity>().Where(c => c.Project.Is(e)).SingleOrDefault() ?? throw new InvalidOperationException(WorkPackageMessage.WorkPackageSyncConfigurationNotFound.NiceToString());

        var workPackages = Database.Query<ProjectWorkPackageEntity>().Where(wp => wp.ProjectPlan.Is(syncConfig.ProjectPlan)).OrderBy(wp => wp.RouteId).ToList();

        var wpDic = workPackages.ToFrozenDictionary(wp => wp.ToLite());

        var wpByIssue = workPackages.Where(wp => wp.IssueKey.HasText()).ToDictionaryEx(wp => wp.IssueKey!);

        var model = args.GetArg<WorkPackageSyncModel>();

        if (syncType == ProjectSynchronizationType.JIRA)
        {
            WorkPackageJIRASynchronizer sync = new WorkPackageJIRASynchronizer(e.ToLite(), syncConfig);
            var config = sync.config.JIRA!;
            var issueByWP = workPackages.Where(wp => wp.IssueKey.HasText()).ToDictionaryEx(wp => wp.ToLite(), wp => wp.IssueKey!);

            var issues = sync.GetIssues(Clock.Today.AddYears(-5), Clock.Today).Result;

            if (workPackages.Any(wp => wp.LastOperationLog()!.Start > model.StartTime))
                throw new InvalidOperationException(WorkPackageMessage.WorkPackagesAreChangedAfterSyncStart.NiceToString());

            if (issues.Any(i => i.Fields != null && i.Fields["updated"] != null && i.Fields["updated"]!.ToString().HasText() && DateTime.Parse(i.Fields["updated"]!.ToString()!).ToUniversalTime() > model.StartTime))
                throw new InvalidOperationException(WorkPackageMessage.JiraIssuesAreChangedAfterSyncStart.NiceToString());

            using (OperationLogic.AllowSave<ProjectWorkPackageEntity>())
            {
                foreach (var workPackage in workPackages)
                {
                    var fields = new JObject
                                {
                                    { "project", new JObject { { "id", sync.jiraProject.Id } } },
                                    { "summary", workPackage.Title },
                                    { "description", PSCLogic.ConvertHtmlToPlainText(workPackage.Description ?? workPackage.ToString()) },
                                    { "issuetype", new JObject { { "name", sync.WorkPackageTypeToJiraIssueType(workPackage.Type!.Value)  } } }
                                };

                    if (workPackage.Parent != null)
                        fields.Add("parent", new JObject { { "key", issueByWP.GetOrThrow(workPackage.Parent) } });

                    fields.Add(config.WorkPackageIDField, workPackage.Id.ToString());
                    fields.Add(config.PurposeField, PSCLogic.ConvertHtmlToPlainText(workPackage.Purpose ?? ""));

                    fields.Add(config.ProgressField, workPackage.Progress * 100);

                    if (workPackage.StartDate.HasValue)
                        fields.Add(config.StartDateField, workPackage.StartDate.Value.ToString("yyyy-MM-dd"));

                    if (workPackage.EndDate.HasValue)
                        fields.Add(config.EndDateField, workPackage.EndDate.Value.ToString("yyyy-MM-dd"));


                    var issue = new JiraIssue
                    {
                        Key = workPackage.IssueKey,
                        Fields = fields
                    };

                    if (workPackage.IssueKey.HasText())
                    {
                        if (issues.Any(i => i.Key == workPackage.IssueKey))
                        {
                            var log = workPackage.LastOperationLog()!.Start;
                            if (workPackage.LastOperationLog()!.Start > model.LastSyncTime)
                            {
                                var hasConflict = model.Conflicts.SingleOrDefault(s => s.WorkPackage.Is(workPackage));
                                if (hasConflict == null || hasConflict.Source == SyncSource.Agile360)
                                    sync.UpdateIssue(issue).WaitSafe();
                            }
                        }
                        else // work package deleted on Jira
                        {
                            var key = sync.CreateIssue(issue).Result;
                            workPackage.InDB().UnsafeUpdate(wp => wp.IssueKey, wp => key);
                            workPackage.IssueKey = key;
                            issueByWP.Remove(workPackage.ToLite());
                            issueByWP.Add(workPackage.ToLite(), key);
                        }
                    }
                    else
                    {
                        var key = sync.CreateIssue(issue).Result;
                        workPackage.InDB().UnsafeUpdate(wp => wp.IssueKey, wp => key);
                        workPackage.IssueKey = key;
                        issueByWP.Add(workPackage.ToLite(), key);
                    }
                    var prevWorkPackage = workPackages.Where(wp => wp.Parent.Is(workPackage.Parent) && (bool)(wp.Route < workPackage.Route)).OrderByDescending(wp => wp.Route).FirstOrDefault();
                    if (prevWorkPackage != null)
                        sync.RankIssues(workPackage.IssueKey, null, issueByWP.GetOrThrow(prevWorkPackage.ToLite())).WaitSafe();
                }

                foreach (var deletedWP in issues.Where(i => i.Fields != null && i.Fields[config.WorkPackageIDField]!.ToString().HasText() && workPackages.None(wp => wp.Id.ToString() == i.Fields![config.WorkPackageIDField]!.ToString())).OrderByDescending(i => sync.JiraIssueTypeToWorkPackageType(i.Fields["issuetype"]!["name"]!.ToString())))
                {
                    sync.DeleteIssue(deletedWP.Key!).WaitSafe();
                }

                foreach (var createdIssue in issues.Where(i => i.Fields != null && i.Fields[config.IsWorkPackageField]!.ToString().HasText() && i.Fields[config.WorkPackageIDField]!.ToString().IsNullOrEmpty()).OrderBy(i => sync.JiraIssueTypeToWorkPackageType(i.Fields["issuetype"]!["name"]!.ToString())))
                {
                    var wp = new ProjectWorkPackageEntity
                    {
                        ProjectPlan = syncConfig.ProjectPlan,
                        IssueKey = createdIssue.Key!,
                        Parent = createdIssue.Fields["parent"] == null ? null : wpByIssue.GetOrThrow(createdIssue.Fields["parent"]!["key"]!.ToString()).ToLite(),
                        Title = createdIssue.Fields["summary"]!.ToString(),
                        Description = createdIssue.Fields["description"]!.ToString(),
                        Purpose = createdIssue.Fields[config.PurposeField]!.ToString(),
                        Progress = createdIssue.Fields[config.ProgressField]!.ToString().HasText() ? decimal.Parse(createdIssue.Fields[config.ProgressField]!.ToString()) / 100 : 0,
                    }.Execute(ProjectWorkPackageOperation.Save);
                    wpByIssue.Add(createdIssue.Key!, wp);
                    createdIssue.Fields[config.WorkPackageIDField] = wp.Id.ToString();
                    sync.UpdateIssue(createdIssue).WaitSafe();
                }

                foreach (var updatedIssue in issues.Where(i => i.Fields[config.WorkPackageIDField]!.ToString().HasText() && DateTime.Parse(i.Fields["updated"]!.ToString()) > model.LastSyncTime).OrderBy(i => sync.JiraIssueTypeToWorkPackageType(i.Fields["issuetype"]!["name"]!.ToString())))
                {
                    var hasConflict = model.Conflicts.SingleOrDefault(s => s.IssueKey == updatedIssue.Key);
                    if (hasConflict == null || hasConflict.Source == SyncSource.JIRA)
                    {
                        var wp = wpByIssue.GetOrThrow(updatedIssue.Key!);
                        wp.Title = updatedIssue.Fields["summary"]!.ToString();
                        wp.Description = updatedIssue.Fields["description"]!.ToString();
                        wp.Purpose = updatedIssue.Fields[config.PurposeField]!.ToString();
                        wp.Progress = updatedIssue.Fields[config.ProgressField]!.ToString().HasText() ? decimal.Parse(updatedIssue.Fields[config.ProgressField]!.ToString()) / 100 : 0;
                        wp.Execute(ProjectWorkPackageOperation.Save);
                    }
                }

            }
        }
        else if (syncType == ProjectSynchronizationType.TFS)
        {
            WorkPackageTFSSynchronizer sync = new WorkPackageTFSSynchronizer(e.ToLite(), syncConfig);

            var config = sync.config.TFS!;
            var workItemsByWP = workPackages.Where(wp => wp.IssueKey.HasText()).ToDictionaryEx(wp => wp.ToLite(), wp => wp.IssueKey!);

            var workItems = sync.GetAllWorkItems(Clock.Today.AddYears(-5), Clock.Today);

            if (workPackages.Any(wp => wp.LastOperationLog()!.Start > model.StartTime))
                throw new InvalidOperationException(WorkPackageMessage.WorkPackagesAreChangedAfterSyncStart.NiceToString());

            if (workItems.Any(i => i.Fields != null && i.Fields["System.ChangedDate"] != null && i.Fields["System.ChangedDate"]!.ToString().HasText() && DateTime.Parse(i.Fields["System.ChangedDate"]!.ToString()!).ToUniversalTime() > model.StartTime))
                throw new InvalidOperationException(WorkPackageMessage.TFSWorkItemsAreChangedAfterSyncStart.NiceToString());

            using (OperationLogic.AllowSave<ProjectWorkPackageEntity>())
            {
                foreach (var workPackage in workPackages)
                {
                    var workItemData = new WorkItemData
                    {
                        Title = workPackage.Title,
                        WorkItemType = sync.WorkPackageTypeToTFSWorkItemType(workPackage.Type!.Value)!,
                        Description = PSCLogic.ConvertHtmlToPlainText(workPackage.Description ?? workPackage.ToString()),
                        ParentId = workPackage.Parent == null ? null : workItemsByWP.GetOrThrow(workPackage.Parent),
                    };

                    workItemData.CustomFields.Add(config.WorkPackageIDField, workPackage.Id.ToString());
                    workItemData.CustomFields.Add(config.PurposeField, PSCLogic.ConvertHtmlToPlainText(workPackage.Purpose ?? ""));
                    workItemData.CustomFields.Add(config.ProgressField, workPackage.Progress * 100);

                    if (workPackage.StartDate.HasValue)
                        workItemData.CustomFields.Add(config.StartDateField, workPackage.StartDate.Value.ToString("yyyy-MM-dd"));

                    if (workPackage.EndDate.HasValue)
                        workItemData.CustomFields.Add(config.EndDateField, workPackage.EndDate.Value.ToString("yyyy-MM-dd"));

                    if (workPackage.IssueKey.HasText())
                    {
                        var wi = workItems.SingleOrDefault(i => i.Id.ToString() == workPackage.IssueKey);
                        if (wi != null)
                        {
                            workItemData.Id = workPackage.IssueKey.ToInt();
                            var log = workPackage.LastOperationLog()!.Start;
                            if (workPackage.LastOperationLog()!.Start > model.LastSyncTime)
                            {
                                var hasConflict = model.Conflicts.SingleOrDefault(s => s.WorkPackage.Is(workPackage));
                                if (hasConflict == null || hasConflict.Source == SyncSource.Agile360)
                                    sync.UpdateWorkItemAsync(workItemData, wi).WaitSafe();
                            }
                        }
                        else // work package deleted on Jira
                        {
                            var key = sync.CreateWorkItemAsync(workItemData).Result.Id.ToString()!;
                            workPackage.InDB().UnsafeUpdate(wp => wp.IssueKey, wp => key);
                            workPackage.IssueKey = key;
                            workItemsByWP.Remove(workPackage.ToLite());
                            workItemsByWP.Add(workPackage.ToLite(), key);
                        }
                    }
                    else
                    {
                        var key = sync.CreateWorkItemAsync(workItemData).Result.Id.ToString()!;
                        workPackage.InDB().UnsafeUpdate(wp => wp.IssueKey, wp => key);
                        workPackage.IssueKey = key;
                        workItemsByWP.Add(workPackage.ToLite(), key);
                    }
                    sync.UpdateWorkItemPositionAsync(int.Parse(workPackage.IssueKey!), int.Parse(workPackage.RouteId!.RemoveEnd(1).Split('.').Last())).WaitSafe();
                }

                foreach (var deletedWP in workItems.Where(i => i.Fields != null && i.Fields[config.WorkPackageIDField]!.ToString().HasText() && workPackages.None(wp => wp.Id.ToString() == i.Fields![config.WorkPackageIDField]!.ToString())).OrderByDescending(i => sync.TFSWorkItemTypeToWorkPackageType(i.Fields["System.WorkItemType"].ToString()!)))
                {
                    sync.DeleteWorkItemAsync(deletedWP.Id!.Value).WaitSafe();
                }

                foreach (var createdWorkItem in workItems.Where(i => i.Fields != null && i.Fields[config.IsWorkPackageField]!.ToString().HasText() && i.Fields[config.WorkPackageIDField]!.ToString().IsNullOrEmpty()).OrderBy(i => sync.TFSWorkItemTypeToWorkPackageType(i.Fields["System.WorkItemType"].ToString()!)))
                {
                    var wp = new ProjectWorkPackageEntity
                    {
                        ProjectPlan = syncConfig.ProjectPlan,
                        IssueKey = createdWorkItem.Id.ToString()!,
                        Parent = createdWorkItem.Fields.TryGetValue("System.Parent", out var parent) ? wpByIssue.GetOrThrow(parent.ToString()!).ToLite() : null,
                        Title = createdWorkItem.Fields["System.Title"].ToString()!,
                        Description = createdWorkItem.Fields["System.Description"].ToString(),
                        Purpose = createdWorkItem.Fields.TryGetValue(config.PurposeField, out var purpose) ? (string)purpose : null,
                        Progress = createdWorkItem.Fields.TryGetValue(config.ProgressField, out var progress) ? (Int64)progress / 100 : 0,
                    }.Execute(ProjectWorkPackageOperation.Save);
                    wpByIssue.Add(createdWorkItem.Id.ToString()!, wp);
                    createdWorkItem.Fields[config.WorkPackageIDField] = wp.Id.ToString();
                    sync.UpdateWorkItemWorkPackageIdAsync(createdWorkItem, wp.Id.ToString()).WaitSafe();
                }

                foreach (var updatedWorkItems in workItems.Where(i => i.Fields[config.WorkPackageIDField]!.ToString().HasText() && DateTime.Parse(i.Fields["System.ChangedDate"].ToString()!) > model.LastSyncTime).OrderBy(i => sync.TFSWorkItemTypeToWorkPackageType(i.Fields["System.WorkItemType"].ToString()!)))
                {
                    var hasConflict = model.Conflicts.SingleOrDefault(s => s.IssueKey == updatedWorkItems.Id.ToString());
                    if (hasConflict == null || hasConflict.Source == SyncSource.JIRA)
                    {
                        var wp = wpByIssue.GetOrThrow(updatedWorkItems.Id.ToString()!);
                        wp.Title = updatedWorkItems.Fields["System.Title"].ToString()!;
                        wp.Description = updatedWorkItems.Fields["System.Description"].ToString();
                        wp.Purpose = updatedWorkItems.Fields.TryGetValue(config.PurposeField, out var purpose) ? (string)purpose : null;
                        wp.Progress = updatedWorkItems.Fields.TryGetValue(config.ProgressField, out var progress) ? (Int64)progress / 100 : 0;
                        wp.Execute(ProjectWorkPackageOperation.Save);
                    }
                }
            }
        }

        new WorkPackageSyncEntity
        {
            Project = e.ToLite(),
            SyncTime = Clock.Now,
        }.Execute(WorkPackageSyncOperation.Save);
    }

    private static void ValidateWorkPackagesForSync(List<ProjectWorkPackageEntity> workPackages, ProjectSynchronizationType syncType, WPSyncConfigurationEntity config)
    {
        var wpDic = workPackages.ToFrozenDictionary(wp => wp.ToLite());

        var emptyType = workPackages.Where(wp => wp.Type == null).ToList();
        if (emptyType.Count > 0)
            throw new InvalidOperationException(WorkPackageMessage.WorkPackageTypeIsNotDefined0.NiceToString(emptyType.Select(wp => wp.UniqID).ToString("\n")));

        var invalidChildType = workPackages.Where(wp => wp.Parent != null && wpDic.GetOrThrow(wp.Parent).Type >= wp.Type).ToList();
        if (invalidChildType.Count > 0)
            throw new InvalidOperationException(WorkPackageMessage.ChildWorkPackageTypeIsNotValidAccordingToTheParentType.NiceToString(invalidChildType.Select(wp => $"{wp.UniqID} {wp.Type}").ToString("\n")));

        var maxLevel = syncType == ProjectSynchronizationType.JIRA ? 3 : syncType == ProjectSynchronizationType.TFS ? 4 : 7;

        var moreThanMaxLevels = workPackages.Where(wp => wp.RouteId!.Count(a => a == '.') > maxLevel).ToList();
        if (moreThanMaxLevels.Count > 0)
            throw new InvalidOperationException(WorkPackageMessage.In0HeirarchyLevelCanNotBeMoreThan1Levels2.NiceToString(syncType.ToString(), maxLevel, moreThanMaxLevels.Select(wp => wp.UniqID).ToString("\n")));

        var isNotMappedTypes = syncType == ProjectSynchronizationType.JIRA ? config.JIRA!.WPTypes.Where(t => t.IsNotMapped).Select(t => t.WorkPackageType).ToList() : 
            config.TFS!.WPTypes.Where(t => t.IsNotMapped).Select(t => t.WorkPackageType).ToList();
        var WPwithNotMappedTypes = workPackages.Where(wp => isNotMappedTypes.Contains(wp.Type!.Value)).ToList();
        if (WPwithNotMappedTypes.Count > 0)
            throw new InvalidOperationException(WorkPackageMessage.WorkPackageTypes0AreNotMappedIn1Settings2.NiceToString(isNotMappedTypes.ToString(","), syncType.NiceToString(), WPwithNotMappedTypes.Select(wp => $"{wp.UniqID} {wp.Type}").ToString("\n")));
    }
}
