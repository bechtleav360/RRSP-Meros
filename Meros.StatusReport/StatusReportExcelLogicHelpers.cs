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

public static class StatusReportExcelLogicHelpers
{
    public static Func<List<Cell>>? GetAdditionalGeneralSheetHeaders;
    public static Func<StatusReportEntity, List<Cell>>? GetAdditionalGeneralSheetData;
    public static Action<WorksheetPart>? SetAdditionalGeneralSheetColumnWidths;

    public static byte[] CreateExcel(IEnumerable<StatusReportEntity> statusReports)
    {
        ExcelPermission.PlainExcel.AssertAuthorized();

        var srList = statusReports.ToList();
        
        foreach (var sr in srList)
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

                AddGeneralSheet(srList, workbookPart, sheets);
                AddTopRisksSheet(srList, workbookPart, sheets);
                AddMilestonesSheet(srList, workbookPart, sheets);
                AddLastActivitiesSheet(srList, workbookPart, sheets);
                AddNextActivitiesSheet(srList, workbookPart, sheets);
                AddDecisionsSheet(srList, workbookPart, sheets);

                workbookPart.Workbook.Save();
            }
            return stream.ToArray();
        }
    }

    private static void AddGeneralSheet(List<StatusReportEntity> statusReports, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        worksheetPart.Worksheet.SetColumnWidths(new Dictionary<int, double> {
                    { 1, 20 },
                    { 2, 15 },
                    { 3, 20 },
                    { 4, 15 },
                    { 5, 15 },
                    { 6, 15 },
                    { 7, 30 },
                    { 8, 15 },
                    { 9, 15 },
                    { 10, 30 },
                    { 11, 30 },
                    { 12, 15 },
                    { 13, 15 },
                    { 14, 30 },
                    { 15, 15 },
                    { 16, 15 },
                    { 17, 30 },
                    { 18, 15 },
                    { 19, 15 },
                    { 20, 30 },
                    { 21, 15 },
                    { 22, 15 },
                    { 23, 30 },
                    { 24, 15 },
                    { 25, 15 },
                    { 26, 15 },
                });
        
        SetAdditionalGeneralSheetColumnWidths?.Invoke(worksheetPart);
        
        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = typeof(StatusReportEntity).NiceName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        var sr = statusReports.First();
        var hasCustomer = PropertyRoute.Construct((StatusReportEntity sr) => sr.Customer).GetImplementations().Types.Count() > 0;

        // Header row
        var headerCells = new List<Cell>
        {
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName() + " Id", CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.ReportDate).NiceName(), CellValues.String, 2)
        };

        if (hasCustomer)
            headerCells.Add(ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Customer).NiceName(), CellValues.String, 2));

        headerCells.AddRange([
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastOverallProgress).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastOverallProgress.Progress).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastOverallProgress).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastOverallProgress.Status).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastOverallProgress).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastOverallProgress.Comment).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.OverallProgress).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.OverallProgress.Progress).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.OverallProgress).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.OverallProgress.Status).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.OverallProgress).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.OverallProgress.Comment).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Budget).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Budget.Comment).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Budget).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Budget.LastStatus).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Budget).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Budget.Status).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Scope).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Scope.Comment).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Scope).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Scope.LastStatus).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Scope).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Scope.Status).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TimeLine).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TimeLine.Comment).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TimeLine).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TimeLine.LastStatus).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TimeLine).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TimeLine.Status).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Resources).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Resources.Comment).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Resources).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Resources.LastStatus).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Resources).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Resources.Status).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RisksAndIssues).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RisksAndIssues.Comment).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RisksAndIssues).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RisksAndIssues.LastStatus).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RisksAndIssues).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RisksAndIssues.Status).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Dependencies).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Dependencies.Comment).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Dependencies).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Dependencies.LastStatus).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Dependencies).NiceName() + " " + ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Dependencies.Status).NiceName(), CellValues.String, 2)
        ]);

        var additionalHeaderCells = GetAdditionalGeneralSheetHeaders?.Invoke();
        if (additionalHeaderCells != null)
            headerCells.AddRange(additionalHeaderCells);

        sheetData.AddRow(headerCells);

        // Data rows - one row per status report
        foreach (var report in statusReports)
        {
            var dataCells = new List<Cell>
            {
                ExcelHelpers.ConstructCell(report.Domain.ToString()!, CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Domain.Id.ToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.ReportDate.ToShortDateString(), CellValues.String, 5)
            };

            if (hasCustomer)
                dataCells.Add(ExcelHelpers.ConstructCell(report.Customer?.ToString() ?? "", CellValues.String, 5));

            dataCells.AddRange([
                ExcelHelpers.ConstructCell(report.LastOverallProgress.Progress.ToString("p2"), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.LastOverallProgress.Status.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.LastOverallProgress.Comment, CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.OverallProgress.Progress.ToString("p2"), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.OverallProgress.Status.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.OverallProgress.Comment, CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Budget.Comment ?? "", CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Budget.LastStatus.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Budget.Status.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Scope.Comment ?? "", CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Scope.LastStatus.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Scope.Status.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.TimeLine.Comment ?? "", CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.TimeLine.LastStatus.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.TimeLine.Status.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Resources.Comment ?? "", CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Resources.LastStatus.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Resources.Status.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.RisksAndIssues.Comment ?? "", CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.RisksAndIssues.LastStatus.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.RisksAndIssues.Status.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Dependencies.Comment ?? "", CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Dependencies.LastStatus.NiceToString(), CellValues.String, 5),
                ExcelHelpers.ConstructCell(report.Dependencies.Status.NiceToString(), CellValues.String, 5)
            ]);

            var additionalDataCells = GetAdditionalGeneralSheetData?.Invoke(report);
            if (additionalDataCells != null)
                dataCells.AddRange(additionalDataCells);

            sheetData.AddRow(dataCells);
        }

        worksheetPart.Worksheet.Save();
    }

    private static void AddTopRisksSheet(List<StatusReportEntity> statusReports, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        worksheetPart.Worksheet.SetColumnWidths(new Dictionary<int, double> {
                    { 1, 20 },
                    { 2, 15 },
                    { 3, 15 },
                    { 4, 10 },
                    { 5, 80 },
                    { 6, 40 },
                    { 7, 10 },
                    { 8, 10 },
                });
        
        var sr = statusReports.First();
        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TopRisksAndIssues).NiceName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        sheetData.AddRow([
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName() + " Id", CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.ReportDate).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TopRisksAndIssues.First().Type).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TopRisksAndIssues.First().RiskOrIssue).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TopRisksAndIssues.First().MitigationMeasure).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TopRisksAndIssues.First().Probability).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.TopRisksAndIssues.First().Impact).NiceName(), CellValues.String, 2)]);

        foreach (var report in statusReports)
        {
            foreach (var item in report.TopRisksAndIssues)
                sheetData.AddRow([
                    ExcelHelpers.ConstructCell(report.Domain.ToString()!, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(report.Domain.Id.ToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(report.ReportDate.ToShortDateString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Type.NiceToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.RiskOrIssue, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.MitigationMeasure, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Probability?.ToString("p2"), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Impact?.ToString("p2"), CellValues.String, 5)]);
        }

        worksheetPart.Worksheet.Save();
    }

    private static void AddMilestonesSheet(List<StatusReportEntity> statusReports, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        worksheetPart.Worksheet.SetColumnWidths(new Dictionary<int, double> {
                    { 1, 20 },
                    { 2, 15 },
                    { 3, 15 },
                    { 4, 50 },
                    { 5, 20 },
                    { 6, 20 },
                    { 7, 50 },
                    { 8, 10 },
                    { 9, 10 },
                });
        
        var sr = statusReports.First();
        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RecentMilestones).NiceName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        sheetData.AddRow([
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName() + " Id", CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.ReportDate).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RecentMilestones.First().Milestone).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RecentMilestones.First().TargetDate).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RecentMilestones.First().ActualDate).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RecentMilestones.First().Comment).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.RecentMilestones.First().Priority).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(StatusReportMessage.Progress.NiceToString(), CellValues.String, 2)]);

        foreach (var report in statusReports)
        {
            var milestones = report.RecentMilestones.Select(m => m.LinkedMilestone).Distinct().NotNull().RetrieveList().ToFrozenDictionaryEx(m => m.ToLite(), m => m.Progress);
            foreach (var item in report.RecentMilestones)
                sheetData.AddRow([
                    ExcelHelpers.ConstructCell(report.Domain.ToString()!, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(report.Domain.Id.ToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(report.ReportDate.ToShortDateString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Milestone, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.TargetDate?.ToShortDateString() ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.ActualDate?.ToShortDateString() ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Comment ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Priority?.NiceToString() ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.LinkedMilestone != null ? milestones.GetOrThrow(item.LinkedMilestone).ToString("p2") : "" , CellValues.String, 5)]);
        }

        worksheetPart.Worksheet.Save();
    }

    private static void AddLastActivitiesSheet(List<StatusReportEntity> statusReports, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        worksheetPart.Worksheet.SetColumnWidths(new Dictionary<int, double> {
                    { 1, 20 },
                    { 2, 15 },
                    { 3, 15 },
                    { 4, 80 },
                    { 5, 20 },
                });
        
        var sr = statusReports.First();
        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastImportantActivities).NiceName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        sheetData.AddRow([
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName() + " Id", CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.ReportDate).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastImportantActivities.First().Activity).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.LastImportantActivities.First().CompletedOn).NiceName(), CellValues.String, 2)]);

        foreach (var report in statusReports)
        {
            foreach (var item in report.LastImportantActivities)
                sheetData.AddRow([
                    ExcelHelpers.ConstructCell(report.Domain.ToString()!, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(report.Domain.Id.ToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(report.ReportDate.ToShortDateString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Activity, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.CompletedOn?.ToShortDateString() ?? "", CellValues.String, 5)]);
        }
        
        worksheetPart.Worksheet.Save();
    }

    private static void AddNextActivitiesSheet(List<StatusReportEntity> statusReports, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        worksheetPart.Worksheet.SetColumnWidths(new Dictionary<int, double> {
                    { 1, 20 },
                    { 2, 15 },
                    { 3, 15 },
                    { 4, 80 },
                    { 5, 20 },
                });
        
        var sr = statusReports.First();
        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.NextImportantActivities).NiceName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        sheetData.AddRow([
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName() + " Id", CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.ReportDate).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.NextImportantActivities.First().Activity).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.NextImportantActivities.First().TargetDate).NiceName(), CellValues.String, 2)]);

        foreach (var report in statusReports)
        {
            foreach (var item in report.NextImportantActivities)
                sheetData.AddRow([
                    ExcelHelpers.ConstructCell(report.Domain.ToString()!, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(report.Domain.Id.ToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(report.ReportDate.ToShortDateString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Activity, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.TargetDate?.ToShortDateString() ?? "", CellValues.String, 5)]);
        }
        
        worksheetPart.Worksheet.Save();
    }

    private static void AddDecisionsSheet(List<StatusReportEntity> statusReports, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        worksheetPart.Worksheet.SetColumnWidths(new Dictionary<int, double> {
                    { 1, 20 },
                    { 2, 15 },
                    { 3, 15 },
                    { 4, 50 },
                    { 5, 20 },
                    { 6, 20 },
                    { 7, 50 },
                });
        
        var sr = statusReports.First();
        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.PendingDecisions).NiceName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        sheetData.AddRow([
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.Domain).NiceName() + " Id", CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.ReportDate).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.PendingDecisions.First().Description).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.PendingDecisions.First().Responsible).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.PendingDecisions.First().Date).NiceName(), CellValues.String, 2),
            ExcelHelpers.ConstructCell(ReflectionTools.GetPropertyInfo((StatusReportEntity sr) => sr.PendingDecisions.First().Comment).NiceName(), CellValues.String, 2)]);

        foreach (var report in statusReports)
        {
            foreach (var item in report.PendingDecisions)
                sheetData.AddRow([
                    ExcelHelpers.ConstructCell(report.Domain.ToString()!, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(report.Domain.Id.ToString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(report.ReportDate.ToShortDateString(), CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Description, CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Responsible?.ToString() ?? "", CellValues.String, 5),
                    ExcelHelpers.ConstructCell(item.Date?.ToShortDateString() ?? "", CellValues.String, 2),
                    ExcelHelpers.ConstructCell(item.Comment ?? "", CellValues.String, 5)]);
        }
        
        worksheetPart.Worksheet.Save();
    }

    private static void AddRow(this SheetData sheetData, List<Cell> cells)
    {
        var row = new Row();
        row.Append(cells);
        sheetData.AppendChild(row);
    }
}
