using DocumentFormat.OpenXml.Packaging;
using Signum.Authorization;
using System.IO;
using DocumentFormat.OpenXml.Spreadsheet;
using DocumentFormat.OpenXml;
using Meros.Project;
using Signum.Excel;
using Signum.Files;
using Meros.Project.Orders;

namespace Meros.ISO;

public static class DocumentQMLogic
{
    [AutoExpressionField]
    public static IQueryable<DocumentQMEntity> Documents(this OrderProjectEntity e) =>
        As.Expression(() => Database.Query<DocumentQMEntity>().Where(a => a.Source.Is(e)));

    [AutoExpressionField]
    public static IQueryable<DocumentQMEntity> Documents(this ProjectEntity e) =>
        As.Expression(() => Database.Query<DocumentQMEntity>().Where(a => a.Source.Is(e)));

    [AutoExpressionField]
    public static IQueryable<DocumentTypeCriteriaEntity> Criterias(this DocumentTypeEntity e) =>
        As.Expression(() => Database.Query<DocumentTypeCriteriaEntity>().Where(a => a.DocumentType.Is(e)));

    [AutoExpressionField]
    public static IQueryable<DocumentQMCommentEntity> Comments(this DocumentQMEntity e) =>
        As.Expression(() => Database.Query<DocumentQMCommentEntity>().Where(a => a.Document.Is(e)));

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm documentQMAttachmentFolder)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<DocumentQMEntity>()
            .WithExpressionFrom((ProjectEntity p) => p.Documents())
            .WithExpressionFrom((OrderProjectEntity p) => p.Documents())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Type,
                e.Name,
                e.Description,
                e.VersionNumber,
                e.ContentStatus,
                e.ResponsibleForDelivering,
                e.ResponsibleForAcceptance,
                e.Source,
            });

        DocumentQMGraph.Register();

        FileTypeLogic.Register(DocumentQMFileType.Attachment, documentQMAttachmentFolder);

        sb.Include<DocumentQMCriteriaEntity>()
              .WithSave(DocumentQMCriteriaOperation.Save)
              .WithDelete(DocumentQMCriteriaOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Document,
                  e.Name,
              });

        sb.Include<DocumentTypeEntity>()
            .WithSave(DocumentTypeOperation.Save)
            .WithDelete(DocumentTypeOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
            });

        sb.Include<DocumentTypeCriteriaEntity>()
              .WithSave(DocumentTypeCriteriaOperation.Save)
              .WithDelete(DocumentTypeCriteriaOperation.Delete)
              .WithExpressionFrom((DocumentTypeEntity dt) => dt.Criterias())
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.DocumentType,
                  e.Name,
              });

        sb.Include<DocumentQMCommentEntity>()
              .WithExpressionFrom((DocumentQMEntity d) => d.Comments())
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Date,
                  e.User,
                  e.Text
              });

        DocumentQMCommentGraph.Register();

        sb.Include<ISODocumentSettingEntity>()
              .WithSave(ISODocumentSettingOperation.Save)
              .WithDelete(ISODocumentSettingOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Type
              });

        new Graph<OrderProjectEntity>.Execute(DocumentQMOperation.CreateISODocuments)
        {
            Execute = (order, args) =>
            {
                if (order.Mixin<OrderProjectIsoMixin>().ISO9001Settings == null)
                    throw new InvalidOperationException(ValidationMessage._0IsEmpty.NiceToString(ModifiableEntity.NicePropertyName(() => order.Mixin<OrderProjectIsoMixin>().ISO9001Settings)));

                var projDocTypes = order.Documents().Select(d => d.Type).Distinct().ToList();

                Database.Query<ISODocumentSettingEntity>()
                    .Where(i => i.Type == order.Mixin<OrderProjectIsoMixin>().ISO9001Settings!.ISO9001ProjectType)
                    .SelectMany(i => i.Documents)
                    .Where(dt => !projDocTypes.Contains(dt.Type))
                    .Select(dt => new DocumentQMEntity
                    {
                        Source = order.ToLite(),
                        Type = dt.Type,
                        Name = dt.Name,
                    }).BulkInsertQueryIds(a => new { a.Source, a.Type });
            },
        }.Register();

        DomainRoleLogic.RegisterDomainDomains<DocumentQMEntity>(d => (Lite<ProjectEntity>)d.Source, d => ((Lite<OrderProjectEntity>)d.Source).Entity.Domains, dr => dr.Mixin<DomainRoleIsoMixin>().DocumentQM, PropertyRoute.Root(typeof(ProjectEntity)));
        DomainRoleLogic.RegisterDomainDomains<DocumentQMCommentEntity>(d => (Lite<ProjectEntity>)d.Document.Entity.Source, d => ((Lite<OrderProjectEntity>)d.Document.Entity.Source).Entity.Domains, dr => dr.Mixin<DomainRoleIsoMixin>().DocumentQM, PropertyRoute.Root(typeof(ProjectEntity)));
        DomainRoleLogic.RegisterDomainDomains<DocumentQMCriteriaEntity>(d => (Lite<ProjectEntity>)d.Document.Entity.Source, d => ((Lite<OrderProjectEntity>)d.Document.Entity.Source).Entity.Domains, dr => dr.Mixin<DomainRoleIsoMixin>().DocumentQM, PropertyRoute.Root(typeof(ProjectEntity)));
    }

    public class DocumentQMGraph : Graph<DocumentQMEntity>
    {
        public static void Register()
        {
            new ConstructFrom<OrderProjectEntity>(DocumentQMOperation.CreateDocumentQMFromOrderProject)
            {
                Construct = (order, args) =>
                {
                    return new DocumentQMEntity
                    {
                        Source = order.ToLite(),
                    };
                }
            }.Register();

            new ConstructFrom<ProjectEntity>(DocumentQMOperation.CreateDocumentQMFromProject)
            {
                Construct = (proj, args) =>
                {
                    return new DocumentQMEntity
                    {
                        Source = proj.ToLite(),
                    };
                }
            }.Register();

            new Execute(DocumentQMOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Delete(DocumentQMOperation.Delete)
            {
                Delete = (e, _) => {
                    e.Comments().UnsafeDelete();
                    e.Delete(); 
                },
            }.Register();

        }
    }


    public class DocumentQMCommentGraph : Graph<DocumentQMCommentEntity>
    {
        public static void Register()
        {
            new Construct(DocumentQMCommentOperation.Create)
            {
                Construct = (args) => new DocumentQMCommentEntity
                {
                    Date = Clock.Now,
                    User = UserEntity.Current
                },
            }.Register();

            new Execute(DocumentQMCommentOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Delete(DocumentQMCommentOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }

    public static byte[] CreateExcel(Lite<OrderProjectEntity> order)
    {
        var docs = Database.Query<DocumentQMEntity>().Where(d => d.Source.Is(order)).ToList();

        if (docs == null || docs.Count == 0)
            throw new ApplicationException(ExcelMessage.ThereAreNoResultsToWrite.NiceToString());

        ExcelPermission.PlainExcel.AssertAuthorized();

        using (MemoryStream stream = new MemoryStream())
        {
            ExcelPermission.PlainExcel.AssertAuthorized();

            //stream.WriteAllBytes(PlainExcelGenerator.Template);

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
                            Width = 20,
                            CustomWidth = true
                        },
                        new DocumentFormat.OpenXml.Spreadsheet.Column 
                        {
                            Min = 2,
                            Max = 3,
                            Width = 50,
                            CustomWidth = true
                        },
                        new DocumentFormat.OpenXml.Spreadsheet.Column 
                        {
                            Min = 4,
                            Max = 5,
                            Width = 20,
                            CustomWidth = true
                        },
                        new DocumentFormat.OpenXml.Spreadsheet.Column
                        {
                            Min = 6,
                            Max = 7,
                            Width = 30,
                            CustomWidth = true
                        },
                        new DocumentFormat.OpenXml.Spreadsheet.Column
                        {
                            Min = 8,
                            Max = 8,
                            Width = 15,
                            CustomWidth = true
                        });

                worksheetPart.Worksheet.AppendChild(columns);

                Sheets sheets = workbookPart.Workbook.AppendChild(new Sheets());

                Sheet sheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = 1, Name = "Documents" };

                sheets.Append(sheet);

                workbookPart.Workbook.Save();

                SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

                // order project
                Row row = new Row();

                row.Append(
                    ConstructCell("Order Projekt", CellValues.String, 2),
                    ConstructCell($"{order}", CellValues.String, 1)
                    );

                sheetData.AppendChild(row);
                sheetData.AppendChild(new Row());

                // header
                row = new Row();

                row.Append(
                    ConstructCell("Dokumenttyp", CellValues.String, 2),
                    ConstructCell("Dokumentname", CellValues.String, 2),
                    ConstructCell("Dokumenten Beschreibung", CellValues.String, 2),
                    ConstructCell("Dokumenten Version", CellValues.String, 2),
                    ConstructCell("Inhaltlicher Stand", CellValues.String, 2),
                    ConstructCell("Verantwortlich Lieferung", CellValues.String, 2),
                    ConstructCell("Verantwortlich Abnahme", CellValues.String, 2),
                    ConstructCell("Status", CellValues.String, 2)
                    );

                sheetData.AppendChild(row);

                // data rows
                foreach (var doc in docs!)
                {
                    row = new Row();

                    row.Append(
                        ConstructCell($"{doc.Type}", CellValues.String, 1),
                        ConstructCell($"{doc.Name}", CellValues.String, 1),
                        ConstructCell($"{doc.Description}", CellValues.String, 3),
                        ConstructCell($"{doc.VersionNumber}", CellValues.String, 1),
                        ConstructCell($"{doc.ContentStatus}", CellValues.String, 1),
                        ConstructCell($"{doc.ResponsibleForDelivering}", CellValues.String, 1),
                        ConstructCell($"{doc.ResponsibleForAcceptance}", CellValues.String, 1),
                        ConstructCell($"{doc.QMStatus?.NiceToString()}", CellValues.String, 1)
                        );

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
                new CellFormat { FontId = 0, FillId = 0, BorderId = 1, ApplyBorder = true, 
                        Alignment = new Alignment() { Vertical = VerticalAlignmentValues.Top } }, // body
                new CellFormat { FontId = 1, FillId = 2, BorderId = 1, ApplyFill = true,
                        Alignment = new Alignment() { Horizontal = HorizontalAlignmentValues.Center , Vertical = VerticalAlignmentValues.Top}}, // header
                new CellFormat { FontId = 0, FillId = 0, BorderId = 1, ApplyBorder = true, 
                        Alignment = new Alignment() { Vertical = VerticalAlignmentValues.Top, WrapText = true } } // wrap text

            );

        Stylesheet styleSheet = new Stylesheet(fonts, fills, borders, cellFormats);

        return styleSheet;
    }


}

