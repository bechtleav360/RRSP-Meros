using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;
using Meros.Project;
using Meros.StatusReport;
using Signum.Utilities.Reflection;

namespace Meros.Financials;

public static class StatusReportFinancialExcelExtension
{
    public static void RegisterExcelExtension()
    {
        StatusReportExcelLogicHelpers.SetAdditionalGeneralSheetColumnWidths += SetFinancialColumnWidths;
        StatusReportExcelLogicHelpers.GetAdditionalGeneralSheetHeaders += GetFinancialHeaders;
        StatusReportExcelLogicHelpers.GetAdditionalGeneralSheetData += GetFinancialData;
    }

    private static void SetFinancialColumnWidths(WorksheetPart worksheetPart)
    {
        var worksheet = worksheetPart.Worksheet;
        var columns = worksheet?.GetFirstChild<Columns>();
        
        if (columns != null)
        {
            var maxColumn = columns.Elements<DocumentFormat.OpenXml.Spreadsheet.Column>().Max(c => c.Max!.Value);
            
            columns.Append(new DocumentFormat.OpenXml.Spreadsheet.Column() { Min = maxColumn + 1, Max = maxColumn + 1, Width = 20, CustomWidth = true });
            columns.Append(new DocumentFormat.OpenXml.Spreadsheet.Column() { Min = maxColumn + 2, Max = maxColumn + 2, Width = 20, CustomWidth = true });
            columns.Append(new DocumentFormat.OpenXml.Spreadsheet.Column() { Min = maxColumn + 3, Max = maxColumn + 3, Width = 20, CustomWidth = true });
            columns.Append(new DocumentFormat.OpenXml.Spreadsheet.Column() { Min = maxColumn + 4, Max = maxColumn + 4, Width = 20, CustomWidth = true });
        }
    }

    private static List<Cell> GetFinancialHeaders()
    {
        return [
            ExcelHelpers.ConstructCell(
                ReflectionTools.GetPropertyInfo((StatusReportFinancialMixin m) => m.TotalRevenue).NiceName(),
                CellValues.String, 2),
            ExcelHelpers.ConstructCell(
                ReflectionTools.GetPropertyInfo((StatusReportFinancialMixin m) => m.TotalExpenditure).NiceName(),
                CellValues.String, 2),
            ExcelHelpers.ConstructCell(
                ReflectionTools.GetPropertyInfo((StatusReportFinancialMixin m) => m.Available).NiceName(),
                CellValues.String, 2),
            ExcelHelpers.ConstructCell(
                ReflectionTools.GetPropertyInfo((StatusReportFinancialMixin m) => m.UtilizationPercent).NiceName(),
                CellValues.String, 2)
        ];
    }

    private static List<Cell> GetFinancialData(StatusReportEntity report)
    {
        var mixin = report.Mixin<StatusReportFinancialMixin>();
        
        return [
            ExcelHelpers.ConstructCell(mixin.TotalRevenue?.ToString("N2") ?? "", CellValues.String, 5),
            ExcelHelpers.ConstructCell(mixin.TotalExpenditure?.ToString("N2") ?? "", CellValues.String, 5),
            ExcelHelpers.ConstructCell(mixin.Available?.ToString("N2") ?? "", CellValues.String, 5),
            ExcelHelpers.ConstructCell(mixin.UtilizationPercent?.ToString("p2") ?? "", CellValues.String, 5)
        ];
    }
}
