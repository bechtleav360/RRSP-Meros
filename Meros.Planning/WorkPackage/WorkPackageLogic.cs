using Meros.Planning.PSC;
using Meros.Project;
using Signum.Utilities.DataStructures;
using Signum.Word;
using Signum.Files;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;
using Signum.Excel;
using System.IO;
using Signum.Utilities.Reflection;
using Meros.Tasks;

using System.Collections.Frozen;
using Newtonsoft.Json.Linq;

namespace Meros.Planning.WorkPackage;

public static class WorkPackageLogic
{
    static Func<Lite<WordTemplateEntity>?> getWorkPackageReportTemplate = null!;
    public static Lite<WordTemplateEntity>? WorkPackageReportTemplate
    {
        get { return getWorkPackageReportTemplate(); }
    }

    [AutoExpressionField]
    public static ProjectWorkPackageTemplateEntity? ReportTemplate(this ProjectWorkPackageEntity e) =>
    As.Expression(() => Database.Query<ProjectWorkPackageTemplateEntity>()
        .Where(pt => pt.Project.Is(e.Project))
        .FirstOrDefault());

    [AutoExpressionField]
    public static WorkPackageConfigurationEntity? WorkPackageConfiguration(this ProjectEntity e) =>
        As.Expression(() => Database.Query<WorkPackageConfigurationEntity>().SingleOrDefault(a => a.Project.Is(e)));

    [AutoExpressionField]
    public static IQueryable<ProjectWorkPackageEntity> Children(this ProjectWorkPackageEntity e) =>
        As.Expression(() => Database.Query<ProjectWorkPackageEntity>().Where(wp => wp.RouteId!.StartsWith(e.RouteId!)));

    public static void Start(SchemaBuilder sb,
        IFileTypeAlgorithm workPackageReportFileFolder,
        IFileTypeAlgorithm workPackageAttachmentFileFolder,
        Func<Lite<WordTemplateEntity>?> getWorkPackageReportTemplateConfig)
    {
        getWorkPackageReportTemplate = getWorkPackageReportTemplateConfig;

        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectWorkPackageEntity>()
                .WithExpressionTo(wp => wp.Children())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.RouteId,
                    e.Title,
                    e.Project,
                });
            ProjectWorkPackageGraph.Register();

            sb.Include<WorkPackageConfigurationEntity>()
                  .WithExpressionFrom((ProjectEntity p) => p.WorkPackageConfiguration())
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Project,
                      e.StartDate,
                      e.WorkingDaysPerWeek,
                      e.WeeksPerSprint,
                      e.PlanTolerance
                  });
            WorkPackageConfigurationGraph.Register();

            sb.Include<ProjectWorkPackageTemplateEntity>()
                .WithSave(ProjectWorkPackageTemplateOperation.Save)
                .WithDelete(ProjectWorkPackageTemplateOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Project,
                    e.Template
                });

            sb.Include<WorkPackageSyncEntity>()
                  .WithSave(WorkPackageSyncOperation.Save)
                  .WithDelete(WorkPackageSyncOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Project,
                      e.SyncTime
                  });

            QueryLogic.Expressions.Register((ProjectWorkPackageEntity e) => e.ReportTemplate());

            sb.Include<WPSyncConfigurationEntity>()
                  .WithSave(WPSyncConfigurationOperation.Save)
                  .WithDelete(WPSyncConfigurationOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Project
                  });

            FileTypeLogic.Register(WorkPackageFileType.ReportFile, workPackageReportFileFolder);
            FileTypeLogic.Register(WorkPackageFileType.Attachment, workPackageAttachmentFileFolder);

            new Graph<ProjectEntity>.Execute(ProjectWorkPackageOperation.SavePlanning)
            {
                Execute = (e, args) =>
                {
                    var list = args.GetArg<List<SavePlanModel>>();

                    foreach (var item in list)
                    {
                        item.WorkPackage.InDB()
                        .UnsafeUpdate()
                        .Set(wp => wp.StartDate, wp => item.StartDate)
                        .Set(wp => wp.EndDate, wp => item.EndDate)
                        .Execute();
                    }
                },
            }.Register();

            new Graph<ProjectEntity>.Execute(ProjectWorkPackageOperation.SyncWorkPackages)
            {
                Execute = (e, args) =>
                {                   
                    var projectName = e.Mixin<ProjectTaskMixin>().SyncIntegration?.ProjectName;

                    var workPackages = Database.Query<ProjectWorkPackageEntity>().Where(wp => wp.Project.Is(e)).OrderBy(wp => wp.RouteId).ToList();

                    var wpDic = workPackages.ToFrozenDictionary(wp => wp.ToLite());
                    
                    var wpByIssue = workPackages.Where(wp => wp.IssueKey.HasText()).ToDictionaryEx(wp => wp.IssueKey!);

                    var model = args.GetArg<WorkPackageSyncModel>();

                    WorkPackageJIRASynchronizer sync = new WorkPackageJIRASynchronizer(e.ToLite());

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
                                { "issuetype", new JObject { { "name", workPackage.Type == WorkPackageType.SubTask ? "Sub-task" : (workPackage.Type?.ToString() ?? (workPackage.Parent == null ? WorkPackageType.Epic.ToString() : WorkPackageType.Story.ToString())) } } }
                            };
    
                            if(workPackage.Parent != null)
                                fields.Add("parent", new JObject { { "key", issueByWP.GetOrThrow(workPackage.Parent) } });

                            fields.Add(sync.config!.JIRA!.WorkPackageIDField, workPackage.Id.ToString());
                            fields.Add(sync.config!.JIRA!.PurposeField, PSCLogic.ConvertHtmlToPlainText(workPackage.Purpose ?? ""));
    
                            fields.Add(sync.config!.JIRA!.ProgressField, workPackage.Progress * 100);

                            if(workPackage.StartDate.HasValue)
                                fields.Add(sync.config!.JIRA!.StartDateField, workPackage.StartDate.Value.ToString("yyyy-MM-dd"));

                            if(workPackage.EndDate.HasValue)
                                fields.Add(sync.config!.JIRA!.EndDateField, workPackage.EndDate.Value.ToString("yyyy-MM-dd"));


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
                                            sync.UpdateIssue(issue);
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
                                sync.RankIssues(workPackage.IssueKey, null, issueByWP.GetOrThrow(prevWorkPackage.ToLite()));
                        }

                        foreach (var deletedWP in issues.Where(i => i.Fields != null && i.Fields[sync.config.JIRA!.WorkPackageIDField]!.ToString().HasText() && workPackages.None(wp => wp.Id.ToString() == i.Fields![sync.config.JIRA!.WorkPackageIDField]!.ToString())).OrderByDescending(i => JiraIssueTypeToWP(i.Fields["issuetype"]!["name"]!.ToString())))
                        {
                            sync.DeleteIssue(deletedWP.Key!);
                        }

                        foreach (var createdIssue in issues.Where(i => i.Fields != null && i.Fields[sync.config.JIRA!.IsWorkPackageField]!.ToString().HasText() && i.Fields[sync.config.JIRA!.WorkPackageIDField]!.ToString().IsNullOrEmpty()).OrderBy(i => JiraIssueTypeToWP(i.Fields["issuetype"]!["name"]!.ToString())))
                        {
                            var wp = new ProjectWorkPackageEntity
                            {
                                Project = e.ToLite(),
                                IssueKey = createdIssue.Key!,
                                Parent = createdIssue.Fields["parent"] == null ? null : wpByIssue.GetOrThrow(createdIssue.Fields["parent"]!["key"]!.ToString()).ToLite(),
                                Title = createdIssue.Fields["summary"]!.ToString(),
                                Description = createdIssue.Fields["description"]!.ToString(),
                                Purpose = createdIssue.Fields[sync.config.JIRA!.PurposeField]!.ToString(),
                                Progress = createdIssue.Fields[sync.config.JIRA!.ProgressField]!.ToString().HasText() ? decimal.Parse(createdIssue.Fields[sync.config.JIRA!.ProgressField]!.ToString()) / 100 : 0,
                            }.Execute(ProjectWorkPackageOperation.Save);
                            wpByIssue.Add(createdIssue.Key!, wp);
                            createdIssue.Fields[sync.config.JIRA!.WorkPackageIDField] = wp.Id.ToString();
                            sync.UpdateIssue(createdIssue);
                        }

                        foreach (var updatedIssue in issues.Where(i => i.Fields[sync.config.JIRA!.WorkPackageIDField]!.ToString().HasText() && DateTime.Parse(i.Fields["updated"]!.ToString()) > model.LastSyncTime).OrderBy(i => JiraIssueTypeToWP(i.Fields["issuetype"]!["name"]!.ToString())))
                        {
                            var hasConflict = model.Conflicts.SingleOrDefault(s => s.IssueKey == updatedIssue.Key);
                            if (hasConflict == null || hasConflict.Source == SyncSource.Jira)
                            {
                                var wp = wpByIssue.GetOrThrow(updatedIssue.Key!);
                                wp.Title = updatedIssue.Fields["summary"]!.ToString();
                                wp.Description = updatedIssue.Fields["description"]!.ToString();
                                wp.Purpose = updatedIssue.Fields[sync.config.JIRA!.PurposeField]!.ToString();
                                wp.Progress = updatedIssue.Fields[sync.config.JIRA!.ProgressField]!.ToString().HasText() ? decimal.Parse(updatedIssue.Fields[sync.config.JIRA!.ProgressField]!.ToString()) / 100 : 0;
                                wp.Execute(ProjectWorkPackageOperation.Save);
                            }
                        }

                        new WorkPackageSyncEntity
                        {
                            Project = e.ToLite(),
                            SyncTime = Clock.Now,
                        }.Execute(WorkPackageSyncOperation.Save);
                    }
                },
            }.Register();
        }

    }

    private static WorkPackageType JiraIssueTypeToWP(string name)
    {
        return name == "Sub-task" ? WorkPackageType.SubTask : Enum.Parse<WorkPackageType>(name);
    }

    public static WorkPackageSyncModel GetConflicts(Lite<ProjectEntity> prj)
    {
        ProjectEntity project = prj.RetrieveFromCache();
        var projectName = project.Mixin<ProjectTaskMixin>().SyncIntegration?.ProjectName;

        if (projectName.IsNullOrEmpty())
            throw new InvalidOperationException(ValidationMessage._0IsNotSet.NiceToString(ModifiableEntity.NicePropertyName(() => project.Mixin<ProjectTaskMixin>().SyncIntegration)));

        var lastSync = Database.Query<WorkPackageSyncEntity>().Where(s => s.Project.Is(prj)).OrderByDescending(s => s.SyncTime).FirstOrDefault()?.SyncTime ?? Clock.Now.AddYears(-1);

        var model = new WorkPackageSyncModel { StartTime = DateTime.Now.ToUniversalTime(), LastSyncTime = lastSync };

        var workPackages = Database.Query<ProjectWorkPackageEntity>().Where(wp => wp.Project.Is(project)).OrderBy(wp => wp.RouteId).ToList();

        var wpDic = workPackages.ToFrozenDictionary(wp => wp.ToLite());

        var wpByIssue = workPackages.Where(wp => wp.IssueKey.HasText()).ToDictionaryEx(wp => wp.IssueKey!);

        var moreThan3Levels = workPackages.Where(wp => wp.RouteId!.Count(a => a == '.') > 3).ToList();
        if (moreThan3Levels.Count > 0)
            throw new InvalidOperationException(WorkPackageMessage.HeirarchyLevelCanNotBeMoreThan3Levels0.NiceToString(moreThan3Levels.Select(wp => wp.UniqID).ToString("\n")));

        var childWithEpicType = workPackages.Where(wp => wp.Parent != null && wp.Type == WorkPackageType.Epic).ToList();
        if (childWithEpicType.Count > 0)
            throw new InvalidOperationException(WorkPackageMessage.TypeCanNotSetToEpic0.NiceToString(childWithEpicType.Select(wp => wp.UniqID).ToString("\n")));

        var parentIsNotEpicType = workPackages.Where(wp => wp.Parent != null && wp.RouteId!.Count(a => a == '.') == 2 && (wp.Type == WorkPackageType.Story || wp.Type == WorkPackageType.Task) && wpDic.GetOrThrow(wp.Parent).Type != WorkPackageType.Epic).Select(wp => wp.Parent!).Distinct().ToList();
        if (parentIsNotEpicType.Count > 0)
            throw new InvalidOperationException(WorkPackageMessage.TypeMustSetToEpic0.NiceToString(parentIsNotEpicType.Select(wp => wpDic.GetOrThrow(wp).UniqID).ToString("\n")));

        var childIsNotSubTask = workPackages.Where(wp => wp.Parent != null && wp.Type != WorkPackageType.SubTask && (wpDic.GetOrThrow(wp.Parent).Type == WorkPackageType.Task || wpDic.GetOrThrow(wp.Parent).Type == WorkPackageType.Story)).ToList();
        if (childIsNotSubTask.Count > 0)
            throw new InvalidOperationException(WorkPackageMessage.TypeMustSetToSubTask0.NiceToString(childIsNotSubTask.Select(wp => wp.UniqID).ToString("\n")));
      
        WorkPackageJIRASynchronizer sync = new WorkPackageJIRASynchronizer(prj);
        sync.CheckCustomFields();
      
        var issueByKey = sync.GetIssues(lastSync.ToDateOnly(), Clock.Today).Result.ToFrozenDictionary(i => i.Key!);
        var conflicts = workPackages.Where(wp => wp.IssueKey.HasText() && wp.LastOperationLog() != null && wp.LastOperationLog()!.Start > lastSync && issueByKey.ContainsKey(wp.IssueKey!)).ToList();

        model.Conflicts = conflicts.Select(wp => new WPSyncConflictEmbedded 
        {
            WorkPackage = wp.ToLite(),
            WPUpdatedOn = wp.LastOperationLog()!.Start,
            IssueKey = wp.IssueKey!,
            IssueUpdatedOn = DateTime.Parse(issueByKey.GetOrThrow(wp.IssueKey!).Fields["updated"]!.ToString()!),
            Source = wp.LastOperationLog()!.Start > DateTime.Parse(issueByKey.GetOrThrow(wp.IssueKey!).Fields["updated"]!.ToString()!) ? SyncSource.Agile360 : SyncSource.Jira,
        }).ToMList();

        return model;
    }

    public static byte[] CreateExcel(Lite<ProjectEntity> project)
    {
        ExcelPermission.PlainExcel.AssertAuthorized();

        using (MemoryStream stream = new MemoryStream())
        {
            using (SpreadsheetDocument document = SpreadsheetDocument.Create(stream, DocumentFormat.OpenXml.SpreadsheetDocumentType.Workbook))
            {
                WorkbookPart workbookPart = document.AddWorkbookPart();
                workbookPart.Workbook = new Workbook();
                Sheets sheets = workbookPart.Workbook.AppendChild(new Sheets());

                // Adding style
                WorkbookStylesPart stylePart = workbookPart.AddNewPart<WorkbookStylesPart>();
                stylePart.Stylesheet = PSCLogic.GenerateStylesheet();
                stylePart.Stylesheet.Save();

                WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
                worksheetPart.Worksheet = new Worksheet();
                SetColumnWidths(worksheetPart.Worksheet, new Dictionary<int, double> {
                    { 1, 10 },
                    { 2, 10 },
                    { 3, 50 },
                    { 4, 10 },
                    { 5, 10 },
                    { 6, 10 },
                    { 7, 10 },
                    { 8, 50 },
                    { 9, 50 },
                    { 10, 10 },
                    { 11, 10 },
                    { 12, 10 },
                    { 13, 50 },
                    { 14, 50 },
                    { 15, 50 },
                    { 16, 50 },
                });

                Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = typeof(ProjectWorkPackageEntity).NicePluralName() };
                sheets.Append(newSheet);

                SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

                // header
                var hRow = new Row();
                List<Cell> cells =
                [
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.UniqID).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.RouteId).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Title).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.StartDate).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.EndDate).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Progress).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Status).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Purpose).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Description).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell($"{ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.MinimumEffort).NiceName()} ({WorkPackageMessage.PD.NiceToString()})", CellValues.String, 2),
                    PSCLogic.ConstructCell($"{ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.RiskDrivenEffort).NiceName()} ({WorkPackageMessage.PD.NiceToString()})", CellValues.String, 2),
                    PSCLogic.ConstructCell($"{ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.PlannedEffort).NiceName()} ({WorkPackageMessage.PD.NiceToString()})", CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Requirements).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Deliverables).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Prerequisites).NiceName(), CellValues.String, 2),
                    PSCLogic.ConstructCell(ReflectionTools.GetPropertyInfo((ProjectWorkPackageEntity wp) => wp.Risks).NiceName(), CellValues.String, 2),
                ];
                hRow.Append(cells);

                sheetData.AppendChild(hRow);

                // data rows
                var nodes = Database.Query<ProjectWorkPackageEntity>().Where(wp => wp.Project.Is(project)).OrderBy(wp => wp.Route).ToList();
                foreach (var node in nodes)
                {
                    var row = new Row();
                    List<Cell> rowCells =
                        [
                            PSCLogic.ConstructCell(node.UniqID, CellValues.String, 1),
                            PSCLogic.ConstructCell(node.RouteId!, CellValues.String, 1),
                            PSCLogic.ConstructCell(node.Title, CellValues.String, 5),
                            PSCLogic.ConstructCell(node.StartDate?.ToShortDateString() ?? "", CellValues.String, 1),
                            PSCLogic.ConstructCell(node.EndDate?.ToShortDateString() ?? "", CellValues.String, 1),
                            PSCLogic.ConstructCell(node.Progress.ToString("p0"), CellValues.String, 1),
                            PSCLogic.ConstructCell(node.Status.NiceToString(), CellValues.String, 1),
                            PSCLogic.ConstructCell(PSCLogic.ConvertHtmlToPlainText(node.Purpose ?? ""), CellValues.String, 5),
                            PSCLogic.ConstructCell(PSCLogic.ConvertHtmlToPlainText(node.Description ?? ""), CellValues.String, 5),
                            PSCLogic.ConstructCell(node.MinimumEffort?.ToString() ?? "", CellValues.String, 1),
                            PSCLogic.ConstructCell(node.RiskDrivenEffort?.ToString() ?? "", CellValues.String, 1),
                            PSCLogic.ConstructCell(node.PlannedEffort?.ToString() ?? "", CellValues.String, 1),
                            PSCLogic.ConstructCell(node.Requirements.ToString("\n") ?? "", CellValues.String, 5),
                            PSCLogic.ConstructCell(node.Deliverables.ToString("\n") ?? "", CellValues.String, 5),
                            PSCLogic.ConstructCell(node.Prerequisites.ToString("\n") ?? "", CellValues.String, 5),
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

    public class WorkPackageConfigurationGraph : Graph<WorkPackageConfigurationEntity>
    {
        public static void Register()
        {
            new Construct(WorkPackageConfigurationOperation.Create)
            {
                Construct = (_) => new WorkPackageConfigurationEntity { },
            }.Register();

            new Execute(WorkPackageConfigurationOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Delete(WorkPackageConfigurationOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }

    public static bool DetectCycle(ProjectWorkPackageEntity wp, HashSet<Lite<ProjectWorkPackageEntity>> visited)
    {
        var lite = wp.ToLite(wp.IsNew);
        if (visited.Contains(lite))
        {
            return true; // Cycle detected
        }

        visited.Add(lite);

        foreach (var predecessor in wp.Prerequisites)
        {
            if (DetectCycle(predecessor.Retrieve(), new HashSet<Lite<ProjectWorkPackageEntity>>(visited)))
            {
                return true;
            }
        }

        visited.Remove(lite);
        return false;
    }

    public class ProjectWorkPackageGraph : Graph<ProjectWorkPackageEntity>
    {
        public static void Register()
        {
            new Execute(ProjectWorkPackageOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    var oldData = e.IsNew ? null : e.InDB(n => new { n.Parent, n.MinimumEffort, n.RiskDrivenEffort, n.PlannedEffort});
                    var isNew = e.IsNew;

                    if(!e.Type.HasValue)
                    {
                        if (e.Parent == null)
                            e.Type = WorkPackageType.Epic;
                        else
                        {
                            var parentType = e.Parent.InDB(wp => wp.Type);
                            e.Type = parentType == WorkPackageType.Epic ? WorkPackageType.Story : WorkPackageType.SubTask;
                        }
                    }

                    if (e.MinimumEffort.HasValue && e.RiskDrivenEffort.HasValue)
                    {
                        var riskWeight = e.Project.RetrieveFromCache().WorkPackageConfiguration()?.RiskDrivenEffortWeight ?? 0.5M;
                        var minimumWeight = 1 - riskWeight;
                        e.PlannedEffort = e.MinimumEffort.Value * minimumWeight + e.RiskDrivenEffort.Value * riskWeight;
                    }
                    else
                        e.PlannedEffort = null;

                    e.HandleSave();

                    if (e.Parent != null)
                        Database.Query<ProjectWorkPackageEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).UnsafeUpdate(wp => wp.AssignedTo, wp => null);

                    if (isNew)
                    {
                        if (e.Parent != null)
                        {
                            e.Save();

                            var parents = Database.Query<ProjectWorkPackageEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateParentEffort(item);
                            }
                        }
                    }
                    else
                    {
                        if (oldData!.MinimumEffort != e.MinimumEffort || oldData.RiskDrivenEffort != e.RiskDrivenEffort || oldData.PlannedEffort != e.PlannedEffort)
                        {
                            e.StartDate = null;
                            e.EndDate = null;
                        }

                        if (oldData!.Parent != null && !oldData!.Parent.Is(e.Parent))
                        {
                            e.Save();
                            var parents = Database.Query<ProjectWorkPackageEntity>().Where(s => s.Project.Is(e.Project) && oldData.Parent!.InDB(p => p.RouteId)!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateParentEffort(item);
                            }
                        }

                        if (e.Parent != null && (oldData.MinimumEffort != e.MinimumEffort || oldData.RiskDrivenEffort != e.RiskDrivenEffort || oldData.PlannedEffort != e.PlannedEffort || !e.Parent.Is(oldData.Parent)))
                        {

                            e.Save();
                            var parents = Database.Query<ProjectWorkPackageEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateParentEffort(item);
                            }
                        }
                    }
                },
            }.Register();

            new Execute(ProjectWorkPackageOperation.CreateSibling)
            {
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<ProjectWorkPackageEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(ProjectWorkPackageOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
                },
            }.Register();

            new Execute(ProjectWorkPackageOperation.Generate)
            {
                Execute = (e, _) =>
                {
                    var tempate = e.ReportTemplate()?.Template ?? WorkPackageReportTemplate ?? throw new InvalidOperationException(WorkPackageMessage.WorkPackageTemplateNotFound.NiceToString());

                    var file = tempate.CreateReportFileContent(e, model: new WorkPackageWordModel(e));
                    e.GeneratedFile = new FilePathEmbedded(WorkPackageFileType.ReportFile, file.FileName, file.Bytes);
                    e.Save();

                    var pd = (Dictionary<string, List<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, List<string>>());
                    var hubKey = $"{TypeLogic.GetCleanName(e.GetType())}{e.Project?.Id}";
                    List<string> parentIds = [e.Parent?.Id.ToString() ?? "Null"];
                    pd.Add(hubKey, parentIds);
                },
            }.Register();

            new Delete(ProjectWorkPackageOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();
                    if (e.Parent != null)
                    {
                        var parents = Database.Query<ProjectWorkPackageEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                        foreach (var item in parents)
                        {
                            UpdateParentEffort(item);
                        }
                    }
                },

            }.Register();
        }

        private static void UpdateParentEffort(ProjectWorkPackageEntity item)
        {
            var children = Database.Query<ProjectWorkPackageEntity>().Where(s => s.Parent.Is(item)).Select(s => new { s.MinimumEffort, s.RiskDrivenEffort, s.PlannedEffort }).ToList();
            var meSum = children.Sum(s => s.MinimumEffort) ?? 0;
            var reSum = children.Sum(s => s.RiskDrivenEffort) ?? 0;
            var peSum = children.Sum(s => s.PlannedEffort) ?? 0;
            if (meSum != item.MinimumEffort || reSum != item.RiskDrivenEffort || peSum != item.PlannedEffort)
            {
                item.InDB().UnsafeUpdate()
                    .Set(w => w.MinimumEffort, w => meSum)
                    .Set(w => w.RiskDrivenEffort, w => reSum)
                    .Set(w => w.PlannedEffort, w => peSum)
                    .Execute();
            }
        }
    }
}

public class WorkPackageWordModel : WordModel<ProjectWorkPackageEntity>
{
    public WorkPackageWordModel(ProjectWorkPackageEntity e) : base(e)
    {
    }

    public static IEnumerable<OpenXmlElement> HtmlToWord(string html, WordTemplateParameters p)
    {
        return HtmlToWordConverter.HtmlToWord(html, p);
    }
}
