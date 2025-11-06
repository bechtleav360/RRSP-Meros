using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;
using HtmlAgilityPack;
using Meros.PlanningProject.Base;
using Meros.PlanningProject.BusinessCase;
using Meros.PlanningProject.RASCI;
using Meros.PlanningProject.WorkPackage;
using Meros.Project;
using Microsoft.SqlServer.Types;
using Signum.API;
using Signum.Authorization.Rules;
using Signum.Excel;
using Signum.Files;
using Signum.Utilities.Reflection;
using Signum.Word;
using System.Collections.ObjectModel;
using System.IO;

namespace Meros.PlanningProject.PSC;

public static class PSCLogic
{
    public static void Start(SchemaBuilder sb, 
        IFileTypeAlgorithm changeRequestReportFileFolder, 
        IFileTypeAlgorithm changeRequestAttachmentFileFolder,
        Func<Lite<WordTemplateEntity>?> getChangeRequestReportTemplateConfig)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        if (sb.WebServerBuilder != null)
        {
            ReflectionServer.RegisterLike(typeof(PSCMessage), () => true);
            PSCServer.Start(sb.WebServerBuilder);
        }

        GoalLogic.Start(sb);
        RequirementLogic.Start(sb);
        AssumptionLogic.Start(sb);
        ConstraintLogic.Start(sb);
        ServiceLogic.Start(sb);
        DeliverableLogic.Start(sb);
        ChangeRequestLogic.Start(sb, changeRequestReportFileFolder, changeRequestAttachmentFileFolder, getChangeRequestReportTemplateConfig);
    }

    public static void RegisterTypeConditions()
    {
        DomainRoleLogic.RegisterDomain<RASCIMatrixEntity>(r => r.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<RASCIMatrixTaskEntity>(rt => rt.Parent!.Entity.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<GoalEntity>(pg => pg.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterParentsDomain<GoalEntity>(DomainCondition.ByParentDomain, sr => sr.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning, compile: true);
        DomainRoleLogic.RegisterChildrenDomain<GoalEntity>(DomainCondition.ByChildrenDomain, sr => sr.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning, compile: true);

        DomainRoleLogic.RegisterDomain<RequirementEntity>(pr => pr.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<AssumptionEntity>(pa => pa.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ServiceEntity>(ps => ps.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);

        TypeConditionLogic.Register(DomainCondition.Domain_Read, (ServiceTemplateEntity st) => st.Domain != null &&
            st.Domain.Entity.MyMember()!.Role!.Entity.Mixin<DomainRolePlanningMixin>().Planning != AccessLevel.None);
        TypeConditionLogic.Register(DomainCondition.Domain_Write, (ServiceTemplateEntity st) => st.Domain != null &&
            st.Domain.Entity.MyMember()!.Role!.Entity.Mixin<DomainRolePlanningMixin>().Planning >= AccessLevel.Write);
        TypeConditionLogic.Register(DomainCondition.Domain_Admin, (ServiceTemplateEntity st) => st.Domain != null &&
            st.Domain.Entity.MyMember()!.Role!.Entity.Mixin<DomainRolePlanningMixin>().Planning >= AccessLevel.Admin);


        DomainRoleLogic.RegisterDomain<DeliverableEntity>(pd => pd.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ConstraintEntity>(pc => pc.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ChangeRequestEntity>(pcr => pcr.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ChangeRequestCommentEntity>(pcrc => pcrc.ChangeRequest.Entity.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ChangeRequestTemplateEntity>(pcrt => pcrt.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
      
        DomainRoleLogic.RegisterDomain<ProjectTeamEntity>(pt => pt.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<PlanningRoleEntity>(pr => pr.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectPlanEntity>(pp => pp.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<PlanBaselineEntity>(pb => pb.ProjectPlan.Entity.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectWorkPackageEntity>(wp => wp.ProjectPlan.Entity.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectWorkPackageTemplateEntity>(wpt => wpt.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<BusinessCaseEntity>(bc => bc.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectBusinessCaseTemplateEntity>(bct => bct.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<CharterEntity>(c => c.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectCharterTemplateEntity>(ct => ct.Source, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<CharterTextBlockEntity>(c => c.Charter!.Entity.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
    }

    public static SqlHierarchyId LastChild<T>(SqlHierarchyId node, Lite<IDomainEntity>? project) where T : Entity, IProjectScope
    {
        using (ExecutionMode.Global())
            return Database.Query<T>()
                .Where(t => t.Domain.Is(project) && (bool)(t.Route.GetAncestor(1) == node))
                .Select(c => (SqlHierarchyId?)c.Route)
                .OrderByDescending(n => n).FirstOrDefault() ?? SqlHierarchyId.Null;
    }

    public static T SetRoute<T>(this T node) where T : Entity, IProjectScope
    {
        var parentRoute = node.Parent != null ? node.Parent.InDB(a => a.Route) : SqlHierarchyId.GetRoot();
        var lastChild = LastChild<T>(parentRoute, node.Domain);
        node.Route = parentRoute.GetDescendant(lastChild, SqlHierarchyId.Null);
        node.SetReadonly(w => w.RouteId, node.Route.ToString().RemoveStart(1).Replace("/", "."));
        return node;
    }

    public static void HandleSave<T>(this T node) where T : Entity, IProjectScope
    {
        List<PrimaryKey?> parentIds = [node.Parent?.Id];
        if (node.IsNew)
        {
            node.SetRoute();
            if(node.Parent != null)
                parentIds.Add(node.Parent.InDB(n => n.Parent)?.Id);
        }
        else
        {
            var oldParent = node.InDB(n => n.Parent);

            if (!oldParent.Is(node.Parent))
            {
                node.SetRoute();
                node.Save();
                using (var ec = new EntityCache())
                {
                    EntityCache.Add(node);
                    RouteFixer.FixRoutes<T>(node.Domain);
                }
                parentIds.Add(oldParent?.Id);
            }
        }
        PSCServer.AddIds(node, parentIds);
    }

    public static void HandleCreateSibling<T>(this T node, T sibling) where T : Entity, IProjectScope
    {
        List<PrimaryKey?> parentIds = [node.Parent?.Id];
        
        var parentRoute = sibling.Parent != null ? sibling.Parent.InDB(a => a.Route) : SqlHierarchyId.GetRoot();
        var nextRoute = Database.Query<T>().Where(w => w.Domain.Is(node.Domain) && w.Parent.Is(node.Parent) &&
            (bool)(w.Route > sibling.Route)).Select(w => w.Route).OrderBy(r => r).FirstOrDefault();

        node.Route = parentRoute.GetDescendant(sibling.Route, nextRoute);
        node.SetReadonly(w => w.RouteId, node.Route.ToString().RemoveStart(1).Replace("/", "."));
        node.Save();

        if(!nextRoute.Equals(SqlHierarchyId.Null))
        {
            using (var ec = new EntityCache())
            {
                EntityCache.Add(node);
                RouteFixer.FixRoutes<T>(node.Domain);
            }
        }

        if (node.Parent != null)
            parentIds.Add(node.Parent.InDB(n => n.Parent)?.Id);

        PSCServer.AddIds(node, parentIds);
    }

    public static void HandleMove<T>(this T node, PSCMoveModel model) where T : Entity, IProjectScope
    {
        List<PrimaryKey?> parentIds = [node.Parent?.Id];
        
        if(model.Sibling.IsNew)
        {
            node.SetReadonly(w => w.Parent, null);
            node.SetRoute();
        }
        else
        {
            var sibling = model.Sibling.Retrieve();
            var parentRoute = sibling.Parent != null ? sibling.Parent.InDB(a => a.Route) : SqlHierarchyId.GetRoot();
            var previousRoute = Database.Query<T>().Where(w => w.Domain.Is(sibling.Domain) && w.Parent.Is(sibling.Parent) &&
                (bool)(w.Route < sibling.Route)).Select(w => w.Route).OrderByDescending(r => r).FirstOrDefault();
            var nextRoute = Database.Query<T>().Where(w => w.Domain.Is(sibling.Domain) && w.Parent.Is(sibling.Parent) &&
                (bool)(w.Route > sibling.Route)).Select(w => w.Route).OrderBy(r => r).FirstOrDefault();

            node.Route = model.MoveTo == PSCMoveTo.After ? parentRoute.GetDescendant(sibling.Route, nextRoute) : parentRoute.GetDescendant(previousRoute, sibling.Route);
            node.SetReadonly(w => w.RouteId, node.Route.ToString().RemoveStart(1).Replace("/", "."));
            node.SetReadonly(w => w.Parent, sibling.Parent);
        }
        node.Save();

        using (var ec = new EntityCache())
        {
            EntityCache.Add(node);
            RouteFixer.FixRoutes<T>(node.Domain);
        }

        if (node.Parent != null)
            parentIds.Add(node.Parent.InDB(n => n.Parent)?.Id);

        PSCServer.AddIds(node, parentIds);
    }

    public static void HandleDelete<T>(this T node) where T : Entity, IProjectScope
    {
        Database.Query<T>()
            .Where(w => w.Domain.Is(node.Domain) && w.RouteId!.StartsWith(node.RouteId!)).OrderByDescending(w => w.Route)
            .ToList()
            .ForEach(w => w.Delete());
        using (var ec = new EntityCache())
        {
            EntityCache.Add(node);
            RouteFixer.FixRoutes<T>(node.Domain);
        }

        List<PrimaryKey?> parentIds = [node.Parent?.Id];
        if (node.Parent != null)
            parentIds.Add(node.Parent.InDB(n => n.Parent)?.Id);

        PSCServer.AddIds(node, parentIds);
    }


    public static byte[] CreateExcel(Lite<ProjectEntity> project)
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
                stylePart.Stylesheet = GenerateStylesheet();
                stylePart.Stylesheet.Save();

                AddGoals(project, workbookPart, sheets);
                AddRequirements(project, workbookPart, sheets);
                AddAssumptions(project, workbookPart, sheets);
                AddConstrains(project, workbookPart, sheets);
                AddServices(project, workbookPart, sheets);
                AddDeliverables(project, workbookPart, sheets);
                AddChangeRequests(project, workbookPart, sheets);

                workbookPart.Workbook.Save();
            }
            return stream.ToArray();
        }
    }

    public static void SetColumnWidths(Worksheet worksheet, Dictionary<int, double> columnWidths)
    {
        Columns columns = new Columns();

        foreach (var columnWidth in columnWidths)
        {
            DocumentFormat.OpenXml.Spreadsheet.Column column = new DocumentFormat.OpenXml.Spreadsheet.Column() { Min = (uint)columnWidth.Key, Max = (uint)columnWidth.Key, Width = columnWidth.Value, CustomWidth = true };
            columns.Append(column);
        }

        worksheet.Append(columns);
    }

    private static void AddGoals(Lite<ProjectEntity> project, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        SetColumnWidths(worksheetPart.Worksheet, new Dictionary<int, double> { {1, 10}, { 2, 10 }, { 3, 50 }, { 4, 50 }, { 5, 20 }, { 6, 10 }, { 7, 20 }, { 8, 40 } });

        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = typeof(GoalEntity).NicePluralName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        // project
        MergeCells mergeCells = new MergeCells();
        mergeCells.Append(new MergeCell() { Reference = new StringValue("B1:H1") });
        worksheetPart.Worksheet.Append(mergeCells);
        Row projectRow = new Row();

        projectRow.Append(
            ConstructCell("Projekt", CellValues.String, 2),
            ConstructCell($"{project}", CellValues.String, 5)
        );

        sheetData.AppendChild(projectRow);

        sheetData.AppendChild(new Row());

        // header
        var hRow = new Row();
        List<Cell> cells =
        [
            ConstructCell(ReflectionTools.GetPropertyInfo((GoalEntity pg) => pg.UniqID).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((GoalEntity pg) => pg.RouteId).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((GoalEntity pg) => pg.Title).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((GoalEntity pg) => pg.Description).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((GoalEntity pg) => pg.KeyResults).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((GoalEntity pg) => pg.Deadline).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((GoalEntity pg) => pg.AcceptedBy).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((GoalEntity pg) => pg.OtherInformation).NiceName(), CellValues.String, 2),
        ];
        hRow.Append(cells);

        sheetData.AppendChild(hRow);

        // data rows
        var goals = Database.Query<GoalEntity>().Where(pg => pg.Domain.Is(project)).OrderBy(pg => pg.Route).ToList();
        foreach (var goal in goals)
        {
            var row = new Row();
            List<Cell> rowCells =
            [
                ConstructCell(goal.UniqID, CellValues.String, 1),
                ConstructCell(goal.RouteId!, CellValues.String, 1),
                ConstructCell(goal.Title, CellValues.String, 5),
                ConstructCell(ConvertHtmlToPlainText(goal.Description ?? ""), CellValues.String, 5),
                ConstructCell(ConvertHtmlToPlainText(goal.KeyResults ?? ""), CellValues.String, 5),
                ConstructCell(goal.Deadline?.ToShortDateString() ?? "", CellValues.String, 1),
                ConstructCell(goal.AcceptedBy?.ToString() ?? "", CellValues.String, 1),
                ConstructCell(ConvertHtmlToPlainText(goal.OtherInformation ?? ""), CellValues.String, 5),
            ];
                    

            row.Append(rowCells);

            sheetData.AppendChild(row);
        }
        worksheetPart.Worksheet.Save();
    }

    private static void AddRequirements(Lite<ProjectEntity> project, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        SetColumnWidths(worksheetPart.Worksheet, new Dictionary<int, double> { { 1, 10 }, { 2, 10 }, { 3, 10 }, { 4, 10 }, { 5, 10 }, { 6, 10 }, { 7, 10 }, { 8, 10 }, {9, 50 }, {10, 50 }, {11, 10 }, {12, 10 }, {13, 50 }, {14, 50 }, {15, 20 } });

        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = typeof(RequirementEntity).NicePluralName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        // header
        var hRow = new Row();
        List<Cell> cells =
        [
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.UniqID).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.RouteId).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.InOut).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.CreationDate).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.Source).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.Type).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.Priority).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.Status).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.Title).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.TargetGoals).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.Estimation).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.Order).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.Description).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.AcceptanceCriteria).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((RequirementEntity pg) => pg.Dependencies).NiceName(), CellValues.String, 2),
        ];
        hRow.Append(cells);

        sheetData.AppendChild(hRow);

        // data rows
        var nodes = Database.Query<RequirementEntity>().Where(pg => pg.Domain.Is(project)).OrderBy(pg => pg.Route)
            .Select(pr => new { pr, Goals = pr.TargetGoals.Select(g => g.Entity.UniqID).ToString(", "), Dependencies = pr.Dependencies.Select(d => d.Entity.UniqID).ToString(", ") } ).ToList();
        foreach (var node in nodes)
        {
            var row = new Row();
            List<Cell> rowCells =
                [
                    ConstructCell(node.pr.UniqID, CellValues.String, 1),
                    ConstructCell(node.pr.RouteId!, CellValues.String, 1),
                    ConstructCell(node.pr.InOut.NiceToString()!, CellValues.String, 1),
                    ConstructCell(node.pr.CreationDate.ToShortDateString()!, CellValues.String, 1),
                    ConstructCell(node.pr.Source ?? "", CellValues.String, 1),
                    ConstructCell(node.pr.Type?.NiceToString() ?? "", CellValues.String, 1),
                    ConstructCell(node.pr.Priority?.NiceToString() ?? "", CellValues.String, 1),
                    ConstructCell(node.pr.Status?.NiceToString() ?? "", CellValues.String, 1),
                    ConstructCell(node.pr.Title, CellValues.String, 5),
                    ConstructCell(node.Goals, CellValues.String, 5),
                    ConstructCell(node.pr.Estimation?.ToString() ?? "", CellValues.String, 1),
                    ConstructCell(node.pr.Order?.ToString() ?? "", CellValues.String, 1),
                    ConstructCell(ConvertHtmlToPlainText(node.pr.Description ?? ""), CellValues.String, 5),
                    ConstructCell(ConvertHtmlToPlainText(node.pr.AcceptanceCriteria ?? ""), CellValues.String, 5),
                    ConstructCell(node.Dependencies, CellValues.String, 5),
                ];

            row.Append(rowCells);

            sheetData.AppendChild(row);
        }
        worksheetPart.Worksheet.Save();
    }

    private static void AddAssumptions(Lite<ProjectEntity> project, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        SetColumnWidths(worksheetPart.Worksheet, new Dictionary<int, double> { { 1, 10 }, { 2, 10 }, { 3, 50 }, { 4, 50 }, { 5, 20 }, { 6, 15 }, { 7, 15 }, { 8, 50 } });

        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = typeof(AssumptionEntity).NicePluralName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        // header
        var hRow = new Row();
        List<Cell> cells =
        [
            ConstructCell(ReflectionTools.GetPropertyInfo((AssumptionEntity pg) => pg.UniqID).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((AssumptionEntity pg) => pg.RouteId).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((AssumptionEntity pg) => pg.Title).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((AssumptionEntity pg) => pg.Description).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((AssumptionEntity pg) => pg.ValidatedBy).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((AssumptionEntity pg) => pg.Deadline).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((AssumptionEntity pg) => pg.ValidationStatus).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((AssumptionEntity pg) => pg.OtherInformation).NiceName(), CellValues.String, 2),
        ];
        hRow.Append(cells);

        sheetData.AppendChild(hRow);

        // data rows
        var nodes = Database.Query<AssumptionEntity>().Where(pg => pg.Domain.Is(project)).OrderBy(pg => pg.RouteId).ToList();
        foreach (var node in nodes)
        {
            var row = new Row();
            List<Cell> rowCells =
                [
                    ConstructCell(node.UniqID, CellValues.String, 1),
                    ConstructCell(node.RouteId!, CellValues.String, 1),
                    ConstructCell(node.Title, CellValues.String, 5),
                    ConstructCell(ConvertHtmlToPlainText(node.Description ?? ""), CellValues.String, 5),
                    ConstructCell(node.ValidatedBy?.ToString() ?? "", CellValues.String, 1),
                    ConstructCell(node.Deadline?.ToShortDateString() ?? "", CellValues.String, 1),
                    ConstructCell(node.ValidationStatus?.NiceToString() ?? "", CellValues.String, 1),
                    ConstructCell(ConvertHtmlToPlainText(node.OtherInformation?? ""), CellValues.String, 5),
                ];

            row.Append(rowCells);

            sheetData.AppendChild(row);
        }
        worksheetPart.Worksheet.Save();
    }

    private static void AddConstrains(Lite<ProjectEntity> project, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        SetColumnWidths(worksheetPart.Worksheet, new Dictionary<int, double> { { 1, 10 }, { 2, 10 }, { 3, 50 }, { 4, 50 }, { 5, 20 }, { 6, 50 } });

        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = typeof(ConstraintEntity).NicePluralName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        // header
        var hRow = new Row();
        List<Cell> cells =
        [
            ConstructCell(ReflectionTools.GetPropertyInfo((ConstraintEntity pg) => pg.UniqID).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ConstraintEntity pg) => pg.RouteId).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ConstraintEntity pg) => pg.Title).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ConstraintEntity pg) => pg.Description).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ConstraintEntity pg) => pg.Owner).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ConstraintEntity pg) => pg.OtherInformation).NiceName(), CellValues.String, 2),
        ];
        hRow.Append(cells);

        sheetData.AppendChild(hRow);

        // data rows
        var nodes = Database.Query<ConstraintEntity>().Where(pg => pg.Domain.Is(project)).OrderBy(pg => pg.RouteId).ToList();
        foreach (var node in nodes)
        {
            var row = new Row();
            List<Cell> rowCells =
                [
                    ConstructCell(node.UniqID, CellValues.String, 1),
                    ConstructCell(node.RouteId!, CellValues.String, 1),
                    ConstructCell(node.Title, CellValues.String, 5),
                    ConstructCell(ConvertHtmlToPlainText(node.Description ?? ""), CellValues.String, 5),
                    ConstructCell(node.Owner?.ToString() ?? "", CellValues.String, 1),
                    ConstructCell(ConvertHtmlToPlainText(node.OtherInformation?? ""), CellValues.String, 5),
                ];

            row.Append(rowCells);

            sheetData.AppendChild(row);
        }
        worksheetPart.Worksheet.Save();
    }

    private static void AddServices(Lite<ProjectEntity> project, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        SetColumnWidths(worksheetPart.Worksheet, new Dictionary<int, double> { { 1, 10 }, { 2, 10 }, { 3, 50 }, { 4, 50 }, { 5, 20 }, { 6, 15 }, {7, 50 }  });

        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = typeof(ServiceEntity).NicePluralName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());
        
        // header
        var hRow = new Row();
        List<Cell> cells =
        [
            ConstructCell(ReflectionTools.GetPropertyInfo((ServiceEntity pg) => pg.UniqID).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ServiceEntity pg) => pg.RouteId).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ServiceEntity pg) => pg.Title).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ServiceEntity pg) => pg.Description).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ServiceEntity pg) => pg.AssignedTo).NiceName(), CellValues.String, 2),
            ConstructCell($"{ReflectionTools.GetPropertyInfo((ServiceEntity pg) => pg.Estimation).NiceName()} ({ProjectMessage.PD.NiceToString()})" , CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ServiceEntity pg) => pg.OtherInformation).NiceName(), CellValues.String, 2),
        ];
        hRow.Append(cells);

        sheetData.AppendChild(hRow);

        // data rows
        var nodes = Database.Query<ServiceEntity>().Where(pg => pg.Domain.Is(project)).OrderBy(pg => pg.Route).ToList();
        foreach (var node in nodes)
        {
            var row = new Row();
            List<Cell> rowCells =
                [
                    ConstructCell(node.UniqID, CellValues.String, 1),
                    ConstructCell(node.RouteId!, CellValues.String, 1),
                    ConstructCell(node.Title, CellValues.String, 5),
                    ConstructCell(ConvertHtmlToPlainText(node.Description ?? ""), CellValues.String, 5),
                    ConstructCell(node.AssignedTo?.ToString() ?? "", CellValues.String, 1),
                    ConstructCell(node.Estimation?.ToString() ?? "", CellValues.String, 1),
                    ConstructCell(ConvertHtmlToPlainText(node.OtherInformation ?? ""), CellValues.String, 5),
                ];

            row.Append(rowCells);

            sheetData.AppendChild(row);
        }
        worksheetPart.Worksheet.Save();
    }

    private static void AddDeliverables(Lite<ProjectEntity> project, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        SetColumnWidths(worksheetPart.Worksheet, new Dictionary<int, double> { { 1, 10 }, { 2, 10 }, { 3, 50 }, { 4, 50 }, { 5, 20 }, { 6, 15 }, { 7, 50 } });

        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = typeof(DeliverableEntity).NicePluralName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        // header
        var hRow = new Row();
        List<Cell> cells =
        [
            ConstructCell(ReflectionTools.GetPropertyInfo((DeliverableEntity pg) => pg.UniqID).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((DeliverableEntity pg) => pg.RouteId).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((DeliverableEntity pg) => pg.Title).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((DeliverableEntity pg) => pg.Description).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((DeliverableEntity pg) => pg.Owner).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((DeliverableEntity pg) => pg.OtherInformation).NiceName(), CellValues.String, 2),
        ];
        hRow.Append(cells);

        sheetData.AppendChild(hRow);

        // data rows
        var nodes = Database.Query<DeliverableEntity>().Where(pg => pg.Domain.Is(project)).OrderBy(pg => pg.Route).ToList();
        foreach (var node in nodes)
        {
            var row = new Row();
            List<Cell> rowCells =
                [
                    ConstructCell(node.UniqID, CellValues.String, 1),
                    ConstructCell(node.RouteId!, CellValues.String, 1),
                    ConstructCell(node.Title, CellValues.String, 5),
                    ConstructCell(ConvertHtmlToPlainText(node.Description ?? ""), CellValues.String, 5),
                    ConstructCell(node.Owner?.ToString() ?? "", CellValues.String, 1),
                    ConstructCell(ConvertHtmlToPlainText(node.OtherInformation ?? ""), CellValues.String, 5),
                ];

            row.Append(rowCells);

            sheetData.AppendChild(row);
        }
        worksheetPart.Worksheet.Save();
    }

    private static void AddChangeRequests(Lite<ProjectEntity> project, WorkbookPart workbookPart, Sheets sheets)
    {
        WorksheetPart worksheetPart = workbookPart.AddNewPart<WorksheetPart>();
        worksheetPart.Worksheet = new Worksheet();
        SetColumnWidths(worksheetPart.Worksheet, new Dictionary<int, double> { 
            { 1, 10 }, 
            { 2, 10 }, 
            { 3, 50 }, 
            { 4, 10 }, 
            { 5, 10 }, 
            { 6, 10 }, 
            { 7, 10 },
            { 8, 50 },
            { 9, 50 },
            { 10, 50 },
            { 11, 50 },
            { 12, 50 },
            { 13, 50 },
        });

        Sheet newSheet = new Sheet() { Id = workbookPart.GetIdOfPart(worksheetPart), SheetId = (uint)(sheets.Elements<Sheet>().Count() + 1), Name = typeof(ChangeRequestEntity).NicePluralName() };
        sheets.Append(newSheet);

        SheetData sheetData = worksheetPart.Worksheet.AppendChild(new SheetData());

        // header
        var hRow = new Row();
        List<Cell> cells =
        [
            ConstructCell(ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.UniqID).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.RouteId).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.Title).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.RequestDate).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.Priority).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.Status).NiceName(), CellValues.String, 2),
            ConstructCell($"{ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.ExactCost).NiceName()} ({ProjectMessage.PD.NiceToString()})", CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.Summary).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.AffectedComponentsOrSystems).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.AffectedThirdPartySystems).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.PlannedReleaseDate).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.ImplementationRisks).NiceName(), CellValues.String, 2),
            ConstructCell(ReflectionTools.GetPropertyInfo((ChangeRequestEntity cr) => cr.NonImplementationRisks).NiceName(), CellValues.String, 2),
        ];
        hRow.Append(cells);

        sheetData.AppendChild(hRow);

        // data rows
        var nodes = Database.Query<ChangeRequestEntity>().Where(pg => pg.Domain.Is(project)).OrderBy(pg => pg.Route).ToList();
        foreach (var node in nodes)
        {
            var row = new Row();
            List<Cell> rowCells =
                [
                    ConstructCell(node.UniqID, CellValues.String, 1),
                    ConstructCell(node.RouteId!, CellValues.String, 1),
                    ConstructCell(node.Title, CellValues.String, 5),
                    ConstructCell(node.RequestDate.ToShortDateString(), CellValues.String, 1),
                    ConstructCell(node.Priority.NiceToString(), CellValues.String, 1),
                    ConstructCell(node.Status.NiceToString(), CellValues.String, 1),
                    ConstructCell(node.Cost, CellValues.String, 1),
                    ConstructCell(ConvertHtmlToPlainText(node.Summary ?? ""), CellValues.String, 5),
                    ConstructCell(ConvertHtmlToPlainText(node.AffectedComponentsOrSystems ?? ""), CellValues.String, 5),
                    ConstructCell(ConvertHtmlToPlainText(node.AffectedThirdPartySystems ?? ""), CellValues.String, 5),
                    ConstructCell(node.PlannedReleaseDate?.ToShortDateString() ?? "", CellValues.String, 1),
                    ConstructCell(ConvertHtmlToPlainText(node.ImplementationRisks?? ""), CellValues.String, 5),
                    ConstructCell(ConvertHtmlToPlainText(node.NonImplementationRisks?? ""), CellValues.String, 5),
                ];

            row.Append(rowCells);

            sheetData.AppendChild(row);
        }
        worksheetPart.Worksheet.Save();
    }

    public static Cell ConstructCell(string value, CellValues dataType, uint styleIndex = 0)
    {
        return new Cell()
        {
            CellValue = new CellValue(value),
            DataType = new EnumValue<CellValues>(dataType),
            StyleIndex = styleIndex
        };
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
                }
            );

        Stylesheet styleSheet = new Stylesheet(fonts, fills, borders, cellFormats);

        return styleSheet;
    }

    public static string ConvertHtmlToPlainText(string html)
    {
        if (string.IsNullOrWhiteSpace(html))
        {
            return string.Empty;
        }

        var htmlDoc = new HtmlDocument();
        htmlDoc.LoadHtml(html);

        return htmlDoc.DocumentNode.InnerText;
    }
}

public static class RouteFixer
{
    public static void FixRoutes<T>(Lite<IDomainEntity>? project) where T : Entity, IProjectScope
    {   
        var nodes = Database.Query<T>().Where(w => w.Domain.Is(project)).OrderBy(w => w.Route).ToList();

        var list = nodes.Select(node => new ProjectScopeNodeInfo<T> { Lite = node.ToLite(), Parent = (Lite<T>?)node.Parent, OldRoute = node.Route }).ToList();

        var parentDic = list.ToDictionary(l => l.Lite);

        var tree = TreeHelper.ToTreeC(list, i => i.Parent != null ? parentDic.GetOrThrow(i.Parent!) : null);

        SetHierarhyId(tree, SqlHierarchyId.GetRoot());

        var changed = new List<ProjectScopeNodeInfo<T>>();

        GetChanged(tree, changed);

        var dic = changed.ToDictionary(l => l.Lite.Id, l => l.NewRoute);

        var updateList = nodes.Where(node => dic.ContainsKey(node.Id)).ToList();

        foreach (var item in updateList)
        {
            item.Route = dic.GetOrThrow(item.Id);
            item.RouteId = dic.GetOrThrow(item.Id).ToString().RemoveStart(1).Replace("/", ".");
            item.Save();
        }
    }

    static void SetHierarhyId<T>(ObservableCollection<Node<ProjectScopeNodeInfo<T>>> tree, SqlHierarchyId newParent)
        where T : Entity, IProjectScope
    {
        var max = SqlHierarchyId.Null;

        foreach (var item in tree.OrderBy(n => n.Value.OldRoute))
        {
            var n = item.Value;
            var newRoute = newParent.GetDescendant(max, SqlHierarchyId.Null);
            n.NewRoute = newRoute;
            max = newRoute;
            SetHierarhyId(item.Children, n.NewRoute);
        }
    }

    static void GetChanged<T>(ObservableCollection<Node<ProjectScopeNodeInfo<T>>> tree, List<ProjectScopeNodeInfo<T>> list)
        where T : Entity, IProjectScope
    {
        foreach (var item in tree)
        {
            var n = item.Value;
            if (!n.OldRoute.Equals(n.NewRoute))
                list.Add(n);

            GetChanged(item.Children, list);
        }
    }
}

internal class ProjectScopeNodeInfo<T>
    where T : Entity, IProjectScope
{
    public Lite<T> Lite { get; set; }
    public Lite<T>? Parent { get; set; }
    public SqlHierarchyId OldRoute { get; set; }
    public SqlHierarchyId NewRoute { get; set; }
}

