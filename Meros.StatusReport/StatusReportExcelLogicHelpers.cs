using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.EMMA;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;
using DocumentFormat.OpenXml.Validation;
using Meros.Project;
using Meros.Protocol;
using Signum.Excel;
using Signum.Utilities;
using Signum.Utilities.Reflection;
using System.IO;
using System.Xml.Linq;

namespace Meros.StatusReport;

static class StatusReportExcelLogicHelpers
{
    public static byte[] CreateExcel(StatusReportEntity sr)
    {
        ExcelPermission.PlainExcel.AssertAuthorized();

        sr.Execute(StatusReportOperation.Save);
        using (MemoryStream stream = new MemoryStream())
        {
            using (SpreadsheetDocument document = SpreadsheetDocument.Create(stream, SpreadsheetDocumentType.Workbook))
            {
                WorkbookPart workbookPart = document.AddWorkbookPart();
                workbookPart.Workbook = new Workbook();
                Sheets sheets = workbookPart.Workbook.AppendChild(new Sheets());

                // Adding style
                WorkbookStylesPart stylePart = workbookPart.AddNewPart<WorkbookStylesPart>();
                stylePart.Stylesheet = ExcelHelpers.GenerateStylesheet();
                stylePart.Stylesheet.Save();

                AddGeneralSheet(sr, workbookPart, sheets);
                AddTopRisksSheet(sr, workbookPart, sheets);
                AddMilestonesSheet(sr, workbookPart, sheets);
                AddLastActivitiesSheet(sr, workbookPart, sheets);
                AddNextActivitiesSheet(sr, workbookPart, sheets);
                AddDecisionsSheet(sr, workbookPart, sheets);

                workbookPart.Workbook.Save();
            }
            return stream.ToArray();
        }
    }

    private static void AddGeneralSheet(StatusReportEntity sr, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        worksheetPart.Worksheet.SetColumnWidths(new Dictionary<int, double> {
                    { 1, 20 },
                    { 2, 50 },
                    { 3, 20 },
                    { 4, 20 },
                });
        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = typeof(StatusReportEntity).NiceName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.Domain.ToString()!, CellValues.String, 5)]);

        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.ReportDate).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.ReportDate.ToShortDateString(), CellValues.String, 5)]);

        if(PropertyRoute.Construct((StatusReportEntity sr) => sr.Customer).GetImplementations().Types.Count() > 0)
            sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Customer).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.Customer?.ToString() ?? "", CellValues.String, 5)]);

        sheetData.AddRow([]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastOverallProgress).NiceName(), CellValues.String, 7)]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastOverallProgress.Progress).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.LastOverallProgress.Progress.ToString("p2"), CellValues.String, 5)]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastOverallProgress.Status).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.LastOverallProgress.Status.NiceToString(), CellValues.String, 5)]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastOverallProgress.Comment).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.LastOverallProgress.Comment, CellValues.String, 5)]);

        sheetData.AddRow([]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.OverallProgress).NiceName(), CellValues.String, 7)]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.OverallProgress.Progress).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.OverallProgress.Progress.ToString("p2"), CellValues.String, 5)]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.OverallProgress.Status).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.OverallProgress.Status.NiceToString(), CellValues.String, 5)]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.OverallProgress.Comment).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.OverallProgress.Comment, CellValues.String, 5)]);

        sheetData.AddRow([]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(StatusReportMessage.KeyProjectIndicators.NiceToString(), CellValues.String, 7)]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(StatusReportMessage.KeyIndicator.NiceToString(), CellValues.String, 7),
                    ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Budget.Comment).NiceName(), CellValues.String, 7),
                    ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Budget.LastStatus).NiceName(), CellValues.String, 7),
                    ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Budget.Status).NiceName(), CellValues.String, 7)]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Budget).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.Budget.Comment ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(sr.Budget.LastStatus.NiceToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(sr.Budget.Status.NiceToString(), CellValues.String, 5)
            ]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Scope).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.Scope.Comment ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(sr.Scope.LastStatus.NiceToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(sr.Scope.Status.NiceToString(), CellValues.String, 5)]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TimeLine).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.TimeLine.Comment ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(sr.TimeLine.LastStatus.NiceToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(sr.TimeLine.Status.NiceToString(), CellValues.String, 5)]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Resources).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.Resources.Comment ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(sr.Resources.LastStatus.NiceToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(sr.Resources.Status.NiceToString(), CellValues.String, 5)]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RisksAndIssues).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.RisksAndIssues.Comment ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(sr.RisksAndIssues.LastStatus.NiceToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(sr.RisksAndIssues.Status.NiceToString(), CellValues.String, 5)]);
        sheetData.AddRow([ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Dependencies).NiceName(), CellValues.String, 4),
                    ExcelHelpers.ConstructCell(sr.Dependencies.Comment ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(sr.Dependencies.LastStatus.NiceToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(sr.Dependencies.Status.NiceToString(), CellValues.String, 5)]);

        worksheetPart.Worksheet.Save();
    }

    private static void AddTopRisksSheet(StatusReportEntity sr, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        worksheetPart.Worksheet.SetColumnWidths(new Dictionary<int, double> {
                    { 1, 10 },
                    { 2, 80 },
                    { 3, 40 },
                });
        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TopRisksAndIssues).NiceName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        sheetData.AddRow([
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TopRisksAndIssues.First().Type).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TopRisksAndIssues.First().RiskOrIssue).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TopRisksAndIssues.First().MitigationMeasure).NiceName(), CellValues.String, 2)]);

        foreach (var item in sr.TopRisksAndIssues)
            sheetData.AddRow([ExcelHelpers.ConstructCell(item.Type.NiceToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.RiskOrIssue, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.MitigationMeasure, CellValues.String, 5)]);

        worksheetPart.Worksheet.Save();
    }

    private static void AddMilestonesSheet(StatusReportEntity sr, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        worksheetPart.Worksheet.SetColumnWidths(new Dictionary<int, double> {
                    { 1, 50 },
                    { 2, 20 },
                    { 3, 20 },
                    { 4, 50 },
                    { 5, 10 },
                    { 6, 10 },
                });
        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RecentMilestones).NiceName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        sheetData.AddRow([
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RecentMilestones.First().Milestone).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RecentMilestones.First().TargetDate).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RecentMilestones.First().ActualDate).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RecentMilestones.First().Comment).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RecentMilestones.First().Priority).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(StatusReportMessage.Progress.NiceToString(), CellValues.String, 2)]);

        var milestones = sr.RecentMilestones.Select(m => m.LinkedMilestone).Distinct().NotNull().RetrieveList().ToFrozenDictionaryEx(m => m.ToLite(), m => m.Progress);
        foreach (var item in sr.RecentMilestones)
            sheetData.AddRow([ExcelHelpers.ConstructCell(item.Milestone, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.TargetDate?.ToShortDateString() ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.ActualDate?.ToShortDateString() ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Comment ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Priority?.NiceToString() ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.LinkedMilestone != null ? milestones.GetOrThrow(item.LinkedMilestone).ToString("p2") : "" , CellValues.String, 5)]);

        worksheetPart.Worksheet.Save();
    }

    private static void AddLastActivitiesSheet(StatusReportEntity sr, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        worksheetPart.Worksheet.SetColumnWidths(new Dictionary<int, double> {
                    { 1, 80 },
                    { 2, 20 },
                });
        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastImportantActivities).NiceName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        sheetData.AddRow([
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastImportantActivities.First().Activity).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastImportantActivities.First().CompletedOn).NiceName(), CellValues.String, 2)]);

        foreach (var item in sr.LastImportantActivities)
            sheetData.AddRow([ExcelHelpers.ConstructCell(item.Activity, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.CompletedOn?.ToShortDateString() ?? "", CellValues.String, 5)]);
        worksheetPart.Worksheet.Save();
    }

    private static void AddNextActivitiesSheet(StatusReportEntity sr, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        worksheetPart.Worksheet.SetColumnWidths(new Dictionary<int, double> {
                    { 1, 80 },
                    { 2, 20 },
                });
        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.NextImportantActivities).NiceName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        sheetData.AddRow([
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.NextImportantActivities.First().Activity).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.NextImportantActivities.First().TargetDate).NiceName(), CellValues.String, 2)]);

        foreach (var item in sr.NextImportantActivities)
            sheetData.AddRow([ExcelHelpers.ConstructCell(item.Activity, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.TargetDate?.ToShortDateString() ?? "", CellValues.String, 5)]);
        worksheetPart.Worksheet.Save();
    }

    private static void AddDecisionsSheet(StatusReportEntity sr, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        worksheetPart.Worksheet.SetColumnWidths(new Dictionary<int, double> {
                    { 1, 50 },
                    { 2, 20 },
                    { 3, 20 },
                    { 4, 50 },
                });
        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.PendingDecisions).NiceName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        sheetData.AddRow([
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.PendingDecisions.First().Description).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.PendingDecisions.First().Responsible).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.PendingDecisions.First().Date).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.PendingDecisions.First().Comment).NiceName(), CellValues.String, 2)]);

        foreach (var item in sr.PendingDecisions)
            sheetData.AddRow([ExcelHelpers.ConstructCell(item.Description, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Responsible?.ToString() ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Date?.ToShortDateString() ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Comment ?? "", CellValues.String, 5)]);
        worksheetPart.Worksheet.Save();
    }

    private static void AddRow(this SheetData sheetData, List<Cell> cells)
    {
        var row = new Row();
        row.Append(cells);
        sheetData.AppendChild(row);
    }
}
