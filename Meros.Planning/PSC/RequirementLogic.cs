using DocumentFormat.OpenXml.Packaging;
using Meros.Planning.WorkPackage;
using Microsoft.AspNetCore.Http.Metadata;
using Signum.Excel;
using Signum.Utilities.Reflection;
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
                CanBeNew = true,
                CanBeModified = true,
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

    class RequirementImportDto
    {
        public int RowNumber { get; set; }
        public string? RouteId { get; set; }
        public RequirementScope? InOut { get; set; }
        public DateTime? CreationDate { get; set; }
        public string? Source { get; set; }
        public RequirementType? Type { get; set; }
        public RequirementPriority? Priority { get; set; }
        public RequirementStatus? Status { get; set; }
        public string? Title { get; set; }
        public List<string> Goals { get; set; } = [];
        public EstimationSizeEntity? Estimation { get; set; }
        public int? Order { get; set; }
        public string? Description { get; set; }
        public string? AcceptanceCriteria { get; set; }
        public List<string> Dependencies { get; set; } = [];
    }

    public static PSCImportResultModel ImportFromExcel(PSCImportModel model)
    {
        PSCImportResultModel result = new();


        var estimations = Database.Query<EstimationSizeEntity>().ToDictionary(s => s.ToString());
        
        var goals = Database.Query<ProjectGoalEntity>().Where(g => g.Project.Is(model.Project)).ToDictionary(g => g.RouteId!);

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
            var requirements = Database.Query<ProjectRequirementEntity>().Where(r => r.Project.Is(model.Project)).ToDictionary(r => r.RouteId!);

            List<RequirementImportDto> importedList = [];

            for (int i = 2; i < rows.Count; i++)
            {
                var idCell = wsPart.CellByAddress($"B{i}");
                var inOutCell = wsPart.CellByAddress($"C{i}");
                var creationDateCell = wsPart.CellByAddress($"D{i}");
                var sourceCell = wsPart.CellByAddress($"E{i}");
                var typeCell = wsPart.CellByAddress($"F{i}");
                var priorityCell = wsPart.CellByAddress($"G{i}");
                var statusCell = wsPart.CellByAddress($"H{i}");
                var titleCell = wsPart.CellByAddress($"I{i}");
                var goalsCell = wsPart.CellByAddress($"J{i}");
                var estimationCell = wsPart.CellByAddress($"K{i}");
                var orderCell = wsPart.CellByAddress($"L{i}");
                var descriptionCell = wsPart.CellByAddress($"M{i}");
                var acceptanceCell = wsPart.CellByAddress($"N{i}");
                var dependenciesCell = wsPart.CellByAddress($"O{i}");

                RequirementImportDto item = new RequirementImportDto { RowNumber = i };
                item.RouteId = idCell != null ? document.GetCellValue(idCell)?.Trim().Trim('.') : null;
                if(inOutCell != null)
                    item.InOut = EnumExtensions.TryParseEnumByNameOrNiceToString<RequirementScope>(document.GetCellValue(inOutCell)?.Trim() ?? "");

                if (creationDateCell != null)
                {
                    var cd = document.GetCellValue(creationDateCell);
                    if (!cd.IsNullOrEmpty())
                        item.CreationDate = ExcelExtensions.FromExcelDate(cd, DateTimeKind.Utc);
                }
                
                if(sourceCell != null)
                    item.Source = document.GetCellValue(sourceCell)?.Trim();

                if (typeCell != null)
                    item.Type = EnumExtensions.TryParseEnumByNameOrNiceToString<RequirementType>(document.GetCellValue(typeCell)?.Trim() ?? "");                

                if (priorityCell != null)
                    item.Priority = EnumExtensions.TryParseEnumByNameOrNiceToString<RequirementPriority>(document.GetCellValue(priorityCell)?.Trim() ?? "");                

                if (statusCell != null)
                    item.Status = EnumExtensions.TryParseEnumByNameOrNiceToString<RequirementStatus>(document.GetCellValue(statusCell)?.Trim() ?? "");

                item.Title = titleCell != null ? document.GetCellValue(titleCell)?.Trim() : null;

                if (goalsCell != null)
                    item.Goals = WorkPackageLogicHelpers.ExtractRouteIds(document.GetCellValue(goalsCell)?.Trim() ?? "");

                if(estimationCell != null)
                    item.Estimation = estimations.TryGetC(document.GetCellValue(estimationCell)?.Trim() ?? "");

                if(orderCell != null && int.TryParse(document.GetCellValue(orderCell)?.Trim(), out int order))
                    item.Order = order;

                item.Description = descriptionCell != null ? document.GetCellValue(descriptionCell)?.Trim() : null;
                item.AcceptanceCriteria = acceptanceCell != null ? document.GetCellValue(acceptanceCell)?.Trim() : null;

                if (dependenciesCell != null)
                    item.Dependencies = WorkPackageLogicHelpers.ExtractRouteIds(document.GetCellValue(dependenciesCell)?.Trim() ?? "");

                if (!item.RouteId.IsNullOrEmpty())
                    importedList.Add(item);
                else
                    AddError(result, PSCMessage.Row01IsNotSet.NiceToString(item.RowNumber, ReflectionTools.GetPropertyInfo((ProjectRequirementEntity r) => r.RouteId).NiceName()));
            }

            var duplicatedIds = importedList.GroupBy(d => d.RouteId!.Trim('.')).Where(gr => gr.Count() > 1).ToList();
            if(duplicatedIds.Count > 0)
            {
                foreach (var item in duplicatedIds)
                    AddError(result, PSCMessage.Id0InFollowingRowsIsRepeated1.NiceToString(item.Key, item.Select(i => i.RowNumber).ToString(", ")));
                return result;
            }

            foreach (var dto in importedList)
            {
                if (!dto.InOut.HasValue)
                    AddError(result, PSCMessage.Row01IsNotSet.NiceToString(dto.RowNumber, ReflectionTools.GetPropertyInfo((ProjectRequirementEntity r) => r.InOut).NiceName()));

                if (dto.RouteId!.Contains('.'))
                {
                    var parentId = dto.RouteId.BeforeLast(".");
                    var inDB = requirements.ContainsKey(parentId + ".");
                    var inExcel = importedList.Any(l => l.RouteId == parentId);
                    if (!inDB && !inExcel)
                        AddError(result, PSCMessage.Row0ParentNodeOfId1NotFound.NiceToString(dto.RowNumber, dto.RouteId));
                }

                var prevRouteId = WorkPackageLogicHelpers.PreviousRoutId(dto.RouteId);
                if (prevRouteId != null)
                {
                    var inDB = requirements.ContainsKey(prevRouteId + ".");
                    var inExcel = importedList.Any(l => l.RowNumber < dto.RowNumber && l.RouteId == prevRouteId);
                    if (!inDB && !inExcel)
                        AddError(result, PSCMessage.Row0PreviousNodeOf1NotFound.NiceToString(dto.RowNumber, dto.RouteId));
                }

                if (!dto.InOut.HasValue)
                    AddError(result, PSCMessage.Row01IsNotSet.NiceToString(dto.RowNumber, ReflectionTools.GetPropertyInfo((ProjectRequirementEntity r) => r.InOut).NiceName()));

                if (dto.Title.IsNullOrEmpty())
                    AddError(result, PSCMessage.Row01IsNotSet.NiceToString(dto.RowNumber, ReflectionTools.GetPropertyInfo((ProjectRequirementEntity r) => r.Title).NiceName()));

                if (dto.Goals.Count > 0)
                {
                    foreach (var goal in dto.Goals)
                    {
                        if (!goals.ContainsKey(goal.Trim('.') + '.'))
                            AddError(result, PSCMessage.Row0GoalNodeWithId1NotFound.NiceToString(dto.RowNumber, goal));
                    }
                }

                if (dto.Dependencies.Count > 0)
                {
                    foreach (var req in dto.Dependencies)
                    {
                        var inDB = requirements.GetValueOrDefault(req.Trim('.') + ".");
                        var inExcel = importedList.SingleOrDefault(l => l.RouteId == req);
                        if (inDB == null && inExcel == null)
                            AddError(result, PSCMessage.Row0DependentNodeWithId1NotFound.NiceToString(dto.RowNumber, req));
                    }
                }
            }

            if (result.ErrorCount > 0)
                return result;

            using (var tr = new Transaction())
            {
                var isNew = false;
                foreach (var dto in importedList)
                {
                    var node = requirements.GetValueOrDefault(dto.RouteId + ".");
                    if (node != null)
                    {
                        node.CreationDate = dto.CreationDate ?? Clock.Now;
                        node.Type = dto.Type;
                        node.Priority = dto.Priority;
                        node.Status = dto.Status;
                        node.InOut = dto.InOut!.Value;
                        node.Source = dto.Source;
                        node.Title = dto.Title!;
                        node.TargetGoals = dto.Goals.Select(g => goals.GetOrThrow(g.Trim('.') + '.').ToLite()).ToMList();
                        node.Estimation = dto.Estimation;
                        node.Order = dto.Order;
                        node.Description = dto.Description;
                        node.AcceptanceCriteria = dto.AcceptanceCriteria;
                        node.Dependencies = dto.Dependencies.Select(r => requirements.GetOrThrow(r.Trim('.') + '.').ToLite()).ToMList();
                    }
                    else
                    {
                        Lite<ProjectRequirementEntity>? parent = dto.RouteId!.Contains('.') ? requirements.GetValueOrDefault(dto.RouteId.BeforeLast(".") + ".")?.ToLite() : null;

                        node = new ProjectRequirementEntity
                        {
                            Project = model.Project,
                            Parent = parent,
                            CreationDate = dto.CreationDate ?? Clock.Now,
                            Type = dto.Type,
                            Priority = dto.Priority,
                            Status = dto.Status,
                            InOut = dto.InOut!.Value,
                            Source = dto.Source,
                            Title = dto.Title!,
                            TargetGoals = dto.Goals.Select(g => goals.GetOrThrow(g.Trim('.') + '.').ToLite()).ToMList(),
                            Estimation = dto.Estimation,
                            Order = dto.Order,
                            Description = dto.Description,
                            AcceptanceCriteria = dto.AcceptanceCriteria,
                            Dependencies = dto.Dependencies.Select(r => requirements.GetOrThrow(r.Trim('.') + '.').ToLite()).ToMList()
                        }.SetRoute();
                        isNew = true;
                    }

                    using (OperationLogic.AllowSave<ProjectRequirementEntity>())
                        node.Save();
                    if (isNew)
                        requirements.Add(node.RouteId!, node);
                    isNew = false;
                    result.ImportedCount++;
                }

                foreach (var dto in importedList.Where(d => d.Dependencies.Count > 0))
                {
                    var node = requirements.GetOrThrow(dto.RouteId + ".");
                    node.Dependencies = dto.Dependencies.Select(r => requirements.GetOrThrow(r.Trim('.') + '.').ToLite()).ToMList();

                    using (OperationLogic.AllowSave<ProjectRequirementEntity>())
                        node.Save();
                }

                if (result.ImportedCount > 0)
                {
                    var pd = (Dictionary<string, List<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, List<string>>());                    
                    pd.Add($"{TypeLogic.GetCleanName(typeof(ProjectRequirementEntity))}{model.Project.Id}", ["Null"]);
                }

                tr.Commit();
            }

            return result;
        }
    }

    public static void AddError(PSCImportResultModel result, string error)
    {
        result.ErrorCount++;
        result.Errors.Add(error);
    }

    public static SpreadSheet.Cell? CellByAddress(this WorksheetPart worksheetPart, string cellAddress)
    {
        return worksheetPart.Worksheet.Descendants<SpreadSheet.Cell>().Where(c => c.CellReference == cellAddress).FirstOrDefault();
    }
}

public static class EnumExtensions
{
    public static TEnum? TryParseEnumByNameOrNiceToString<TEnum>(string input) where TEnum : struct, Enum
    {
        if (string.IsNullOrWhiteSpace(input))
            return null;

        // Try by Name (case-insensitive)
        if (Enum.TryParse<TEnum>(input, ignoreCase: true, out var result))
            return result;

        // Try by NiceToString (case-sensitive, since NiceToString uses localized strings)
        foreach (var value in Enum.GetValues(typeof(TEnum)).Cast<TEnum>())
        {
            if (value.NiceToString() == input)
                return value;
        }

        return null;
    }

    public static TEnum ParseEnumByNameOrNiceToString<TEnum>(string input) where TEnum : struct, Enum
    {
        return TryParseEnumByNameOrNiceToString<TEnum>(input)
            ?? throw new ArgumentException($"Value '{input}' is not a valid {typeof(TEnum).Name} name or NiceToString.");
    }
}

