using DocumentFormat.OpenXml.Packaging;
using Signum.Excel;
using System.IO;
using SpreadSheet = DocumentFormat.OpenXml.Spreadsheet;

namespace Meros.Planning.PSC;

public static class RequirementLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectRequirementEntity>()
                .WithIndex(e => e.RouteId)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.RouteId,
                    e.Title,
                    e.Project,
                });
            ProjectRequirementGraph.Register();

            sb.Include<EstimationSizeEntity>()
                  .WithSave(SizeOperation.Save)
                  .WithDelete(SizeOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name,
                      e.Min,
                      e.Max
                  });
        }
    }

    public class ProjectRequirementGraph : Graph<ProjectRequirementEntity>
    {
        public static void Register()
        {
            new Execute(ProjectRequirementOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.HandleSave();
                },
            }.Register();

            new Delete(ProjectRequirementOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();
                },
            }.Register();
        }
    }

    public static PSCImportResultModel ImportFromExcel(PSCImportModel model)
    {
        PSCImportResultModel result = new();

        using (var ms = new MemoryStream(model.File.BinaryFile))
        using (var document = SpreadsheetDocument.Open(ms, false))
        {
            WorkbookPart workbookPart = document.WorkbookPart!;

            WorksheetPart wsPart = document.GetWorksheetPartById("rId1");

            var data = wsPart.Worksheet.Descendants<SpreadSheet.SheetData>().Single();

            var rows = data.Descendants<SpreadSheet.Row>().ToList();
            if (rows.Count == 0)
            {
                result.ImportedCount = 0;
                result.ErrorCount = 0;
                return result;
            }

            using (var tr = new Transaction())
            {
                for (int i = 2; i <= rows.Count; i++)
                {
                    var idCell = wsPart.CellByAddress($"A{i}");
                    var titleCell = wsPart.CellByAddress($"B{i}");
                    var descriptionCell = wsPart.CellByAddress($"C{i}");

                    if (idCell == null || titleCell == null)
                        continue;

                    var id = document.GetCellValue(idCell)?.Trim();
                    var title = document.GetCellValue(titleCell)?.Trim();
                    var description = descriptionCell == null ? null : document.GetCellValue(descriptionCell)?.Trim();

                    if (id.IsNullOrEmpty() || title.IsNullOrEmpty())
                        continue;

                    var node = Database.Query<ProjectRequirementEntity>().Where(n => n.Project.Is(model.Project) && n.RouteId == id).SingleOrDefault();
                    if (node != null)
                    {
                        result.AlreadyExistsCount++;
                        continue;
                    }

                    Lite<ProjectRequirementEntity>? parent = null;

                    if (id.Contains('.'))
                    {
                        parent = Database.Query<ProjectRequirementEntity>().Where(n => n.Project.Is(model.Project) && n.RouteId == id.BeforeLast(".") + ".").SingleOrDefault()?.ToLite();
                        if (parent == null)
                        {
                            result.ErrorCount++;
                            result.Errors.Add(PSCMessage.ParentOf0NotFound.NiceToString(id));
                            continue;
                        }
                    }
                    // todo: if id > 1 check prev id is available

                    node = new ProjectRequirementEntity
                    {
                        Project = model.Project,
                        Parent = parent,
                        Title = title,
                        Description = description,
                    }.Execute(ProjectRequirementOperation.Save);
                    result.ImportedCount++;

                }
                tr.Commit();
            }

            return result;
        }
    }

    public static SpreadSheet.Cell? CellByAddress(this WorksheetPart worksheetPart, string cellAddress)
    {
        return worksheetPart.Worksheet.Descendants<SpreadSheet.Cell>().Where(c => c.CellReference == cellAddress).FirstOrDefault();
    }

}

