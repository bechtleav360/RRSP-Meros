
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;
using Meros.PlanningProject.PSC;
using Meros.Project;
using Meros.Protocol;
using Meros.Tasks;
using Newtonsoft.Json.Linq;
using Signum.Excel;
using Signum.Utilities.Reflection;
using Signum.Utilities.Synchronization;
using Signum.Word;
using System.Collections.Frozen;
using System.IO;
using System.Text.RegularExpressions;
using SpreadSheet = DocumentFormat.OpenXml.Spreadsheet;

namespace Meros.PlanningProject.WorkPackage;

static class WorkPackageLogicHelpers
{
    public static byte[] CreateExcel(Lite<ProjectPlanEntity> projectPlan)
    {
        ExcelPermission.PlainExcel.AssertAuthorized();

        using (MemoryStream stream = new MemoryStream())
        {
            using (SpreadsheetDocument document = SpreadsheetDocument.Create(stream, SpreadsheetDocumentType.Workbook))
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
                var hRow = new Row();
                List<Cell> cells =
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
                    var row = new Row();
                    List<Cell> rowCells =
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

            var sn = typeof(ProjectWorkPackageEntity).NicePluralName();
            WorksheetPart wsPart = document.GetWorksheetPartBySheetName(sn);
            if (wsPart.Worksheet == null)
                throw new InvalidOperationException($"Worksheet with name '{sn}' not found!");

            var data = wsPart.Worksheet.Descendants<SheetData>().Single();

            var rows = data.Descendants<Row>().ToList();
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
                var row = rows[i - 1];
                var idCell = row.GetCell("A");
                var titleCell = row.GetCell("B");
                var startCell = row.GetCell("C");
                var endCell = row.GetCell("D");
                var prerequisitesCell = row.GetCell("E");
                var descriptionCell = row.GetCell("F");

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

                var prevRouteId = PreviousRoutId(dto.RouteId);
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

                    PSCServer.AddProjectPlan(model.ProjectPlan);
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
        Columns columns = new Columns();

        foreach (var columnWidth in columnWidths)
        {
            SpreadSheet.Column column = new SpreadSheet.Column() { Min = (uint)columnWidth.Key, Max = (uint)columnWidth.Key, Width = columnWidth.Value, CustomWidth = true };
            columns.Append(column);
        }

        worksheet.Append(columns);
    }
}
