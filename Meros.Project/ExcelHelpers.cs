using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Spreadsheet;
using HtmlAgilityPack;

namespace Meros.Project;

public static class ExcelHelpers
{
    public static string SanitizeXmlString(string? value)
    {
        if (string.IsNullOrEmpty(value))
            return string.Empty;

        var sanitized = new System.Text.StringBuilder(value.Length);
        foreach (char c in value)
        {
            if (IsValidXmlChar(c))
                sanitized.Append(c);
        }
        return sanitized.ToString();
    }

    private static bool IsValidXmlChar(char c)
    {
        return c == 0x9 || c == 0xA || c == 0xD ||
               (c >= 0x20 && c <= 0xD7FF) ||
               (c >= 0xE000 && c <= 0xFFFD);
    }

    public static Stylesheet GenerateStylesheet()
    {
        Fonts fonts = new Fonts(
            new Font( // Index 0 - default
                new FontSize() { Val = 10 }
            ),
            new Font( // Index 1 - header
                new FontSize() { Val = 10 },
                new Bold(),
                new Color() { Rgb = "FFFFFF" }
            ),
            new Font( // Index 2 - body bold
                new FontSize() { Val = 10 },
                new Bold()
            ));

        Fills fills = new Fills(
                new Fill(new PatternFill() { PatternType = PatternValues.None }), // Index 0 - default
                new Fill(new PatternFill() { PatternType = PatternValues.Gray125 }), // Index 1 - default
                new Fill(new PatternFill(new ForegroundColor { Rgb = new HexBinaryValue() { Value = "66666666" } })
                { PatternType = PatternValues.Solid }) // Index 2 - header
            );

        Borders borders = new Borders(
                new Border(), // index 0 default
                new Border( // index 1 black border
                    new LeftBorder(new Color() { Auto = true }) { Style = BorderStyleValues.Thin },
                    new RightBorder(new Color() { Auto = true }) { Style = BorderStyleValues.Thin },
                    new TopBorder(new Color() { Auto = true }) { Style = BorderStyleValues.Thin },
                    new BottomBorder(new Color() { Auto = true }) { Style = BorderStyleValues.Thin },
                    new DiagonalBorder())
            );

        CellFormats cellFormats = new CellFormats(
                new CellFormat(), // default
                new CellFormat // 1 body
                {
                    FontId = 0,
                    FillId = 0,
                    BorderId = 0,
                    NumberFormatId = 49, // Text
                    ApplyNumberFormat = true,
                    ApplyBorder = true,
                    Alignment = new Alignment() { Vertical = VerticalAlignmentValues.Top }
                },
                new CellFormat // 2 header
                {
                    FontId = 1,
                    FillId = 2,
                    BorderId = 1,
                    ApplyFill = true,
                    Alignment = new Alignment() { Horizontal = HorizontalAlignmentValues.Center, Vertical = VerticalAlignmentValues.Center }
                },
                new CellFormat // 3 vertical header
                {
                    FontId = 1,
                    FillId = 2,
                    BorderId = 1,
                    ApplyFill = true,
                    Alignment = new Alignment() { TextRotation = (UInt32Value)180, Horizontal = HorizontalAlignmentValues.Center, Vertical = VerticalAlignmentValues.Center }
                },
                new CellFormat // 4 bold body
                {
                    FontId = 2,
                    FillId = 0,
                    BorderId = 0,
                    ApplyBorder = true,
                    Alignment = new Alignment() { Vertical = VerticalAlignmentValues.Top }
                },
                new CellFormat // 5 wrap text
                {
                    FontId = 0,
                    FillId = 0,
                    BorderId = 0,
                    ApplyBorder = true,
                    Alignment = new Alignment() { Vertical = VerticalAlignmentValues.Top, WrapText = true }
                },
                new CellFormat // 6 Text
                {
                    FontId = 0,
                    FillId = 0,
                    BorderId = 0,
                    NumberFormatId = 49, // Text
                    ApplyNumberFormat = true,
                    ApplyBorder = true,
                    Alignment = new Alignment() { Vertical = VerticalAlignmentValues.Top }
                },
                new CellFormat // 7 header Left align
                {
                    FontId = 1,
                    FillId = 2,
                    BorderId = 1,
                    ApplyFill = true,
                    Alignment = new Alignment() { Horizontal = HorizontalAlignmentValues.Left, Vertical = VerticalAlignmentValues.Center }
                }
            );

        Stylesheet styleSheet = new Stylesheet(fonts, fills, borders, cellFormats);

        return styleSheet;
    }

    public static void SetColumnWidths(this Worksheet worksheet, Dictionary<int, double> columnWidths)
    {
        Columns columns = new Columns();

        foreach (var columnWidth in columnWidths)
        {
            DocumentFormat.OpenXml.Spreadsheet.Column column = new DocumentFormat.OpenXml.Spreadsheet.Column() { Min = (uint)columnWidth.Key, Max = (uint)columnWidth.Key, Width = columnWidth.Value, CustomWidth = true };
            columns.Append(column);
        }

        worksheet.Append(columns);
    }

    public static Cell ConstructCell(string? value, CellValues dataType, uint styleIndex = 0)
    {
        return new Cell()
        {
            CellValue = new CellValue(SanitizeXmlString(value)),
            DataType = new EnumValue<CellValues>(dataType),
            StyleIndex = styleIndex
        };
    }

    public static string ConvertHtmlToPlainText(string html)
    {
        if (string.IsNullOrWhiteSpace(html))
        {
            return string.Empty;
        }

        var htmlDoc = new HtmlDocument();
        htmlDoc.LoadHtml(html);

        // Convert block-level elements and <br> tags to newlines
        foreach (var node in htmlDoc.DocumentNode.Descendants().ToList())
        {
            if (node.Name == "br")
            {
                node.ParentNode.ReplaceChild(HtmlNode.CreateNode("\n"), node);
            }
            else if (node.Name is "p" or "div" or "h1" or "h2" or "h3" or "h4" or "h5" or "h6" or "li")
            {
                // Add newline after block elements
                if (node.NextSibling != null)
                {
                    node.ParentNode.InsertAfter(HtmlNode.CreateNode("\n"), node);
                }
            }
        }

        var text = htmlDoc.DocumentNode.InnerText;

        // Clean up excessive whitespace while preserving single newlines
        text = System.Text.RegularExpressions.Regex.Replace(text, @"[ \t]+", " "); // Multiple spaces/tabs to single space
        text = System.Text.RegularExpressions.Regex.Replace(text, @"\n[ \t]+", "\n"); // Remove spaces after newlines
        text = System.Text.RegularExpressions.Regex.Replace(text, @"[ \t]+\n", "\n"); // Remove spaces before newlines
        text = System.Text.RegularExpressions.Regex.Replace(text, @"\n{3,}", "\n\n"); // Max 2 consecutive newlines

        return text.Trim();
    }
}
