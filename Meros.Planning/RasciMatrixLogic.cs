using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;
using DocumentFormat.OpenXml;
using Meros.Project;
using Meros.Project.Customers;
using Signum.Excel;
using System.IO;
using Microsoft.VisualStudio.Services.Common;

namespace Meros.Planning;

public static class RasciMatrixLogic
{

    [AutoExpressionField]
    public static ProjectRASCIMatrixEntity? RASCIMatrix(this ProjectEntity e) =>
        As.Expression(() => Database.Query<ProjectRASCIMatrixEntity>().Where(a => a.Project.Is(e)).SingleOrDefault());

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<RASCIMatrixTemplateEntity>()
                .WithVirtualMList(e => e.Tasks, t => t.Parent)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name
                });

            RASCIMatrixTemplateGraph.Register();

            sb.Include<RASCIMatrixTemplateTaskEntity>()
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Parent,
                      e.Task
                  });

            RASCIMatrixTemplateTaskGraph.Register();

            sb.Include<ProjectRoleEntity>()
                  .WithSave(ProjectRoleOperation.Save)
                  .WithDelete(ProjectRoleOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Project,
                      e.Name
                  });

            sb.Include<ProjectRASCIMatrixEntity>()
                .WithVirtualMList(e => e.Tasks, t => t.Parent)
                .WithExpressionFrom((ProjectEntity p) => p.RASCIMatrix())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Project
                });

            ProjectRASCIMatrixGraph.Register();

            sb.Include<ProjectRASCIMatrixTaskEntity>()
                  .WithSave(ProjectRASCIMatrixTaskOperation.Save)
                  .WithDelete(ProjectRASCIMatrixTaskOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Parent,
                      e.Task
                  });
        }
    }

    public class RASCIMatrixTemplateGraph : Graph<RASCIMatrixTemplateEntity>
    {
        public static void Register()
        {
            new ConstructFrom<RASCIMatrixTemplateEntity>(RASCIMatrixTemplateOperation.Clone)
            {
                Construct = (e, args) => new RASCIMatrixTemplateEntity
                {
                    Name = "Clone " + e.Name,
                    Roles = e.Roles.ToMList(),
                    Tasks = e.Tasks.Select(t => new RASCIMatrixTemplateTaskEntity { Task = t.Task, Description = t.Description, IsHeader = t.IsHeader, Roles = t.Roles.Select(r => new RASCIMatrixTaskRoleEmbedded { RASCI = r.RASCI, Role = r.Role }).ToMList() }).ToMList(),
                }
            }.Register();

            new Execute(RASCIMatrixTemplateOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    using (OperationLogic.AllowSave<RASCIMatrixTemplateTaskEntity>())
                        e.Save();
                },
            }.Register();

            new Delete(RASCIMatrixTemplateOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }

    public class RASCIMatrixTemplateTaskGraph : Graph<RASCIMatrixTemplateTaskEntity>
    {
        public static void Register()
        {
            new Execute(RASCIMatrixTemplateTaskOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                },
            }.Register();

            new Delete(RASCIMatrixTemplateTaskOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }


    public class ProjectRASCIMatrixGraph : Graph<ProjectRASCIMatrixEntity>
    {
        public static void Register()
        {
            new ConstructFrom<RASCIMatrixTemplateEntity>(ProjectRASCIMatrixOperation.CreateFromTemplate)
            {
                Construct = (e, args) => 
                {
                    var project = args.GetArg<Lite<ProjectEntity>>();
                    var projectRoles = Database.Query<ProjectRoleEntity>().Where(p => p.Project.Is(project)).ToList();
                    e.Roles.Where(r => !projectRoles.Any(pr => pr.Name == r.Name)).Select(r => new ProjectRoleEntity { Project = project, Name = r.Name}).BulkInsertQueryIds(e => new {e.Project, e.Name });
                    var rolesDic = Database.Query<ProjectRoleEntity>().Where(p => p.Project.Is(project)).ToDictionary(r => r.Name);

                    return new ProjectRASCIMatrixEntity
                    {
                        Project = project,
                        Name = e.Name,
                        Roles = e.Roles.Select(r => rolesDic.GetOrThrow(r.Name)).ToMList(),
                        Tasks = e.Tasks.Select(t => new ProjectRASCIMatrixTaskEntity { Task = t.Task, Description = t.Description, IsHeader = t.IsHeader, Roles = t.Roles.Select(r => new RASCIMatrixTaskRoleEmbedded { RASCI = r.RASCI, Role = rolesDic.GetOrThrow(r.Role.Name) }).ToMList() }).ToMList(),
                    };
                }
            }.Register();

            new Execute(ProjectRASCIMatrixOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    using (OperationLogic.AllowSave<ProjectRASCIMatrixTaskEntity>())
                        e.Save();
                },
            }.Register();

            new Delete(ProjectRASCIMatrixOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }

    public static byte[] CreateExcel(ProjectRASCIMatrixEntity rasciMatrix)
    {
        ExcelPermission.PlainExcel.AssertAuthorized();

        using (MemoryStream stream = new MemoryStream())
        {
            using (SpreadsheetDocument document = SpreadsheetDocument.Create(stream, DocumentFormat.OpenXml.SpreadsheetDocumentType.Workbook))
            {
                WorkbookPart workbookPart = document.AddWorkbookPart();
                workbookPart.Workbook = new Workbook();

                WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
                worksheetPart.Worksheet = new Worksheet();

                // Adding style
                WorkbookStylesPart stylePart = workbookPart.AddNewPart<WorkbookStylesPart>();
                stylePart.Stylesheet = GenerateStylesheet();
                stylePart.Stylesheet.Save();

                // Setting up columns
                Columns columns = new Columns(
                    new DocumentFormat.OpenXml.Spreadsheet.Column
                    {
                        Min = 1,
                        Max = 1,
                        Width = 50,
                        CustomWidth = true
                    },
                    new DocumentFormat.OpenXml.Spreadsheet.Column
                    {
                        Min = 2,
                        Max = (UInt32)rasciMatrix.Roles.Count() + 1,
                        Width = 10,                            
                        CustomWidth = true
                    }
                );                

                worksheetPart.Worksheet.AppendChild(columns);

                Sheets sheets = workbookPart.Workbook.AppendChild(new Sheets());

                Sheet sheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = 1, Name = "RASCI Matrix" };

                sheets.Append(sheet);

                workbookPart.Workbook.Save();

                SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

                // project
                Row row = new Row();

                row.Append(
                    ConstructCell("Projekt", CellValues.String, 2),
                    ConstructCell($"{rasciMatrix.Project}", CellValues.String, 1)
                );

                sheetData.AppendChild(row);
                sheetData.AppendChild(new Row());

                // header
                row = new Row();
                var cells = new List<Cell>
                {
                    ConstructCell("Rolle / Aufgabe", CellValues.String, 2)
                };
                rasciMatrix.Roles.ForEach(role => cells.Add(ConstructCell(role.Name, CellValues.String, 3)));
                row.Append(cells);

                sheetData.AppendChild(row);

                // data rows
                foreach (var task in rasciMatrix.Tasks!)
                {
                    row = new Row();
                    var rowCells = new List<Cell>
                    {
                        ConstructCell(task.Task, CellValues.String, task.IsHeader ? 4 : 1U)
                    };
                    
                    rasciMatrix.Roles.ForEach(role => 
                    {
                        var rasci = task.Roles.FirstOrDefault(tr => tr.Role.Is(role))?.RASCI ?? "";
                        rowCells.Add(ConstructCell(rasci, CellValues.String, 1));
                    });

                    row.Append(rowCells);

                    sheetData.AppendChild(row);
                }

                worksheetPart.Worksheet.Save();
                workbookPart.Workbook.Save();
            }
            return stream.ToArray();
        }
    }

    private static Cell ConstructCell(string value, CellValues dataType, uint styleIndex = 0)
    {
        return new Cell()
        {
            CellValue = new CellValue(value),
            DataType = new EnumValue<CellValues>(dataType),
            StyleIndex = styleIndex
        };
    }

    private static Stylesheet GenerateStylesheet()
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
                new CellFormat
                {
                    FontId = 0,
                    FillId = 0,
                    BorderId = 0,
                    ApplyBorder = true,
                    Alignment = new Alignment() { Vertical = VerticalAlignmentValues.Top }
                }, // 1 body
                new CellFormat
                {
                    FontId = 1,
                    FillId = 2,
                    BorderId = 1,
                    ApplyFill = true,
                    Alignment = new Alignment() { Horizontal = HorizontalAlignmentValues.Center, Vertical = VerticalAlignmentValues.Center }
                }, // 2 header
                new CellFormat
                {
                    FontId = 1,
                    FillId = 2,
                    BorderId = 1,
                    ApplyFill = true,
                    Alignment = new Alignment() { TextRotation = (UInt32Value)180,  Horizontal = HorizontalAlignmentValues.Center, Vertical = VerticalAlignmentValues.Center }
                }, // 3 vertical header
                new CellFormat
                {
                    FontId = 2,
                    FillId = 0,
                    BorderId = 0,
                    ApplyBorder = true,
                    Alignment = new Alignment() { Vertical = VerticalAlignmentValues.Top }
                }, // 4 bold body
                new CellFormat
                {
                    FontId = 0,
                    FillId = 0,
                    BorderId = 1,
                    ApplyBorder = true,
                    Alignment = new Alignment() { Vertical = VerticalAlignmentValues.Top, WrapText = true }
                } // 5 wrap text

            );

        Stylesheet styleSheet = new Stylesheet(fonts, fills, borders, cellFormats);

        return styleSheet;
    }

}
