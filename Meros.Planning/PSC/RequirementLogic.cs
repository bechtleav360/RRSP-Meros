using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;
using Meros.Planning.WBS;
using Microsoft.Extensions.Hosting;
using Microsoft.SqlServer.Types;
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

            new Execute(ProjectRequirementOperation.CreateSibling)
            {
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<ProjectRequirementEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(ProjectRequirementOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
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


        var estimations = Database.Query<EstimationSizeEntity>().ToDictionary(s => s.ToString());

        using (var ms = new MemoryStream(model.File.BinaryFile))
        using (var document = SpreadsheetDocument.Open(ms, false))
        {
            WorkbookPart workbookPart = document.WorkbookPart!;

            WorksheetPart wsPart = document.GetWorksheetPartBySheetName(typeof(ProjectRequirementEntity).NicePluralName());

            var data = wsPart.Worksheet.Descendants<SpreadSheet.SheetData>().Single();

            var rows = data.Descendants<SpreadSheet.Row>().ToList();
            if (rows.Count < 2)
            {
                result.ImportedCount = 0;
                result.ErrorCount = 0;
                return result;
            }
            var rootIsMissed = false;
            using (var tr = new Transaction())
            {
                for (int i = 2; i <= rows.Count && !rootIsMissed; i++)
                {
                    var idCell = wsPart.CellByAddress($"B{i}");
                    var inOutCell = wsPart.CellByAddress($"C{i}");
                    var originCell = wsPart.CellByAddress($"D{i}");
                    var isFunctionalCell = wsPart.CellByAddress($"E{i}");
                    var titleCell = wsPart.CellByAddress($"F{i}");
                    var estimationCell = wsPart.CellByAddress($"H{i}");
                    var orderCell = wsPart.CellByAddress($"I{i}");
                    var descriptionCell = wsPart.CellByAddress($"J{i}");
                    var testCaseCell = wsPart.CellByAddress($"K{i}");
                    var idealCell = wsPart.CellByAddress($"L{i}");
                    var goalCell = wsPart.CellByAddress($"M{i}");
                    var minimumCell = wsPart.CellByAddress($"N{i}");

                    if (idCell == null || titleCell == null)
                        continue;

                    var id = document.GetCellValue(idCell)?.Trim().Trim('.');


                    var title = document.GetCellValue(titleCell)?.Trim();

                    if (id.IsNullOrEmpty() || title.IsNullOrEmpty())
                        continue;

                    var node = Database.Query<ProjectRequirementEntity>().Where(n => n.Project.Is(model.Project) && n.RouteId == id + ".").SingleOrDefault();
                    if(node != null)
                    {
                        if(!model.UpdateExistingRecords)
                        {
                            result.AlreadyExistsCount++;
                            continue;
                        }

                        node.Title = title;
                    }
                    else
                    {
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

                        var prevRouteId = PreviousRoutId(id);
                        if (prevRouteId != null)
                        {
                            var prevNode = Database.Query<ProjectRequirementEntity>().Where(n => n.Project.Is(model.Project) && n.RouteId == prevRouteId + ".").SingleOrDefault()?.ToLite();
                            if (prevNode == null)
                            {
                                result.ErrorCount++;
                                result.Errors.Add(PSCMessage.PreviousNodeOf0NotFound.NiceToString(id));
                                if (!id.Contains('.'))
                                {
                                    result.Errors.Add(PSCMessage.Because0IsARootNodeAndIsMissedImportProcessCannotContinuedAndIsStopped.NiceToString(prevRouteId));
                                    rootIsMissed = true;
                                }
                                continue;
                            }
                        }

                        node = new ProjectRequirementEntity
                        {
                            Project = model.Project,
                            Parent = parent,
                            Title = title,
                        }.SetRoute();
                    }

                    if (inOutCell != null)
                    {
                        Enum.TryParse(document.GetCellValue(inOutCell)?.Trim(), true, out RequirementScope inOut);
                        node.InOut = inOut;
                    }

                    if (originCell != null)
                    {
                        Enum.TryParse(document.GetCellValue(originCell)?.Trim(), true, out RequirementOrigin origin);
                        node.Origin = origin;
                    }

                    if (isFunctionalCell != null)
                    {
                        bool.TryParse(document.GetCellValue(isFunctionalCell)?.Trim(), out bool isFunctional);
                        node.IsFunctional = isFunctional;
                    }

                    if (estimationCell != null)
                    {
                        node.Estimation = estimations.TryGetC(document.GetCellValue(estimationCell)?.Trim() ?? "");

                    }

                    if (orderCell != null)
                    {
                        int.TryParse(document.GetCellValue(orderCell)?.Trim(), out int order);
                        node.Order = order;
                    }

                    node.Description = descriptionCell == null ? null : document.GetCellValue(descriptionCell)?.Trim();
                    node.TestCase = testCaseCell == null ? null : document.GetCellValue(testCaseCell)?.Trim();
                    node.Ideal = idealCell == null ? null : document.GetCellValue(idealCell)?.Trim();
                    node.Goal = goalCell == null ? null : document.GetCellValue(goalCell)?.Trim();
                    node.Minimum = minimumCell == null ? null : document.GetCellValue(minimumCell)?.Trim();

                    using (OperationLogic.AllowSave<ProjectRequirementEntity>())
                        node.Save();

                    result.ImportedCount++;
                }
                if(result.ImportedCount > 0)
                {
                    var pd = (Dictionary<string, List<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, List<string>>());                    
                    pd.Add($"{TypeLogic.GetCleanName(typeof(ProjectRequirementEntity))}{model.Project.Id}", ["Null"]);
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

    static string? PreviousRoutId(string inputStr)
    {
        var lastNumber = inputStr.Split('.').Last().ToInt();

        if(lastNumber > 1 && inputStr.Contains("."))
            return $"{inputStr.BeforeLast(".")}.{lastNumber - 1}";

        if(lastNumber > 1)
            return (lastNumber -1).ToString();

        return null;
    }
}

