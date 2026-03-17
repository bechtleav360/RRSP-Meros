using DocumentFormat.OpenXml;
using Meros.PlanningProject.PSC;
using Meros.Project;
using Meros.Protocol;
using Meros.Tasks;
using Microsoft.SqlServer.Types;
using Signum.Authorization;
using Signum.Files;
using Signum.Word;
using System.Collections.ObjectModel;


namespace Meros.PlanningProject.WorkPackage;

public static class WorkPackageLogic
{
    static Func<Lite<WordTemplateEntity>?> getWorkPackageReportTemplate = null!;
    public static Lite<WordTemplateEntity>? WorkPackageReportTemplate
    {
        get { return getWorkPackageReportTemplate(); }
    }

    [AutoExpressionField]
    public static int TotalItems(this UserEntity u) => 
        As.Expression(() => u.RigidTasks().Count() + u.ProtocolPoints().Count() + u.WorkPackages().Count());

    [AutoExpressionField]
    public static int TotalItemsNeedingAttention(this UserEntity u) =>
    As.Expression(() =>
        u.RigidTasks().Count(t => t.DueDate != null && t.DueDate < Clock.Now) +
        u.ProtocolPoints().Count(pp => pp.Deadline != null && pp.Deadline.Value < Clock.Today) +
        u.WorkPackages().Count(wp => wp.EndDate != null && wp.EndDate < Clock.Now));

    [AutoExpressionField]
    public static int ItemsOnTrack(this UserEntity u) =>
    As.Expression(() =>
        u.RigidTasks().Count(t => t.DueDate == null || t.DueDate >= Clock.Now) +
        u.ProtocolPoints().Count(pp => pp.Deadline == null || pp.Deadline.Value >= Clock.Today) +
        u.WorkPackages().Count(wp => wp.EndDate == null || wp.EndDate >= Clock.Now));

    [AutoExpressionField]
    public static IQueryable<ProjectWorkPackageEntity> WorkPackages(this UserEntity u) =>
        As.Expression(() => Database.Query<ProjectWorkPackageEntity>().Where(a => a.AssignedTo != null && a.AssignedTo.Entity.Users.Any(usr => usr.User.Is(u))));

    [AutoExpressionField]
    public static ProjectWorkPackageTemplateEntity? ReportTemplate(this ProjectWorkPackageEntity e) =>
        As.Expression(() => Database.Query<ProjectWorkPackageTemplateEntity>()
            .Where(pt => pt.Project.Is(e.ProjectPlan.InDB(pp => pp.Project)))
            .FirstOrDefault());

    [AutoExpressionField]
    public static IQueryable<ProjectWorkPackageEntity> Children(this ProjectWorkPackageEntity e) =>
        As.Expression(() => Database.Query<ProjectWorkPackageEntity>().Where(wp => wp.ProjectPlan.Is(e.ProjectPlan) && !wp.Is(e) && wp.RouteId!.StartsWith(e.RouteId!)));

    [AutoExpressionField]
    public static bool HasChild(this ProjectWorkPackageEntity e) =>
        As.Expression(() => e.Children().Any());

    public static void Start(SchemaBuilder sb,
        IFileTypeAlgorithm workPackageReportFileFolder,
        IFileTypeAlgorithm workPackageAttachmentFileFolder,
        Func<Lite<WordTemplateEntity>?> getWorkPackageReportTemplateConfig)
    {
        MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(ProjectPlanMixin));

        getWorkPackageReportTemplate = getWorkPackageReportTemplateConfig;

        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        if (sb.WebServerBuilder != null)
        {
            WorkPackageServer.Start(sb.WebServerBuilder);
        }

        sb.Include<ProjectPlanEntity>()
            .WithConstruct(ProjectPlanOperation.Create)
            .WithSave(ProjectPlanOperation.Save, (pp, _) => {
                pp.Save();
                var project = pp.Project.Retrieve();
                if (project.Mixin<ProjectPlanMixin>().DefaultPlan == null)
                {
                    using (OperationLogic.AllowSave<ProjectEntity>())
                    {
                        project.Mixin<ProjectPlanMixin>().DefaultPlan = pp.ToLite();
                        project.Save();
                    }
                }
        })
        .WithDelete(ProjectPlanOperation.Delete)
        .WithUniqueIndex(e => new { e.Project, e.Name });

        QueryLogic.Queries.Register(typeof(ProjectPlanEntity), () => DynamicQueryCore.Auto(
            from e in Database.Query<ProjectPlanEntity>()
            select new
            {
                Entity = e,
                e.Id,
                e.Name,
                e.StartDate,
                e.EndDate,
                e.Project,
                Plan = e.Id.ToString()
            }
        ).ColumnDisplayName(a => a.Plan, () => WorkPackageMessage.LinkToPlan.NiceToString()));

        sb.Include<PlanBaselineEntity>()
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.ProjectPlan,                      
                  e.Name,
                  e.Date
              });

        PlanBaselineGraph.Register();

        sb.Include<ProjectWorkPackageEntity>()
            .WithExpressionTo(wp => wp.Children())
            .WithExpressionFrom((UserEntity u) => u.WorkPackages())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.UniqID,
                e.RouteId,
                e.Title,
                e.ProjectPlan,
            });
        ProjectWorkPackageGraph.Register();

        QueryLogic.Expressions.Register((ProjectWorkPackageEntity wp) => wp.HasChild());
        QueryLogic.Expressions.Register((UserEntity u) => u.TotalItems(), WorkPackageMessage.TotalItems);
        QueryLogic.Expressions.Register((UserEntity u) => u.TotalItemsNeedingAttention(), WorkPackageMessage.TotalItemsNeedingAttention);
        QueryLogic.Expressions.Register((UserEntity u) => u.ItemsOnTrack(), WorkPackageMessage.ItemsOnTrack);

        sb.Include<ProjectWorkPackageTemplateEntity>()
            .WithUniqueIndex(e => new { e.Project, e.Template })
            .WithSave(ProjectWorkPackageTemplateOperation.Save)
            .WithDelete(ProjectWorkPackageTemplateOperation.Delete)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Project,
                e.Template
            });

        QueryLogic.Expressions.Register((ProjectWorkPackageEntity e) => e.ReportTemplate());

        FileTypeLogic.Register(WorkPackageFileType.ReportFile, workPackageReportFileFolder);
        FileTypeLogic.Register(WorkPackageFileType.Attachment, workPackageAttachmentFileFolder);

        new Graph<ProjectPlanEntity>.Execute(ProjectWorkPackageOperation.UpdateManualByEffort)
        {
            Execute = (e, args) =>
            {
                var list = args.GetArg<List<SavePlanModel>>();

                foreach (var item in list)
                {
                    item.WorkPackage.InDB()
                    .UnsafeUpdate()
                    .Set(wp => wp.StartDate, wp => item.StartDate)
                    .Set(wp => wp.EndDate, wp => item.EndDate)
                    .Set(wp => wp.EffectiveDuration, wp => WorkingDaysBetween(item.StartDate, item.EndDate))
                    .Execute();
                }
            },
        }.Register();

        Schema.Current.EntityEvents<MilestoneEntity>().Saved += (e, args) => {
            if(Transaction.UserData.TryGetValue("UpdateByWP", out var id) && id.ToString() == e.Id.ToString())
                return;

            Transaction.UserData["UpdateByMilestone"] = e.Id.ToString();
            var list = Database.Query<ProjectWorkPackageEntity>().Where(wp => wp.Milestone.Is(e)).ToList();
            foreach (var wp in list)
            {
                wp.StartDate = e.TargetDate.ToDateTime(DateTimeKind.Utc);
                wp.EndDate = e.TargetDate.ToDateTime(DateTimeKind.Utc);
                wp.Title = e.Name;
                wp.Description = e.Description;
                wp.Progress = e.Progress;
                wp.Execute(ProjectWorkPackageOperation.Save);
            }
        };


        DomainRoleLogic.RegisterModuleName(typeof(WorkPackageLogic), () => typeof(ProjectWorkPackageEntity).NicePluralName());
        DomainRoleLogic.RegisterDomain<ProjectPlanEntity>(pp => pp.Project);
        DomainRoleLogic.RegisterDomain<PlanBaselineEntity>(pb => pb.ProjectPlan.Entity.Project);
        DomainRoleLogic.RegisterDomain<ProjectWorkPackageEntity>(wp => wp.ProjectPlan.Entity.Project);
        DomainRoleLogic.RegisterDomain<ProjectWorkPackageTemplateEntity>(wpt => wpt.Project);
    }

    public static void SetPlannedEffort(ProjectWorkPackageEntity e)
    {
        var projectPlan = e.ProjectPlan.Retrieve();

        if (e.MinimumEffort.HasValue && e.RiskDrivenEffort.HasValue)
        {
            var riskWeight = projectPlan.RiskDrivenEffortWeight;
            var minimumWeight = 1 - riskWeight;
            e.PlannedEffort = RoundUpToNearestHalf(e.MinimumEffort.Value * minimumWeight + e.RiskDrivenEffort.Value * riskWeight);
        }
        else
            e.PlannedEffort = null;
    }

    public static decimal WorkingDaysBetween(DateTime startDate, DateTime endDate)
    {
        decimal workingDays = 0;

        while (startDate < endDate)
        {
            if (startDate.DayOfWeek != DayOfWeek.Saturday && startDate.DayOfWeek != DayOfWeek.Sunday)
            {
                workingDays += (decimal)Math.Min(1, (endDate - startDate).TotalDays);
            }

            startDate = startDate.AddDays(1);
        }

        return RoundUpToNearestHalf(workingDays);
    }

    public static DateTime PlusWorkingDays(DateTime date, decimal duration)
    {
        var currentDate = date;
        var countedDays = 0;

        while (countedDays < duration)
        {
            currentDate = currentDate.AddDays((double)Math.Min(1, duration - countedDays));
            if (currentDate.DayOfWeek != DayOfWeek.Saturday && currentDate.DayOfWeek != DayOfWeek.Sunday)
            { // Weekday (Monday-Friday)
                countedDays++;
            }
        }
        return currentDate;
    }

    public static DateTime MinusWorkingDays(DateTime date, decimal duration)
    {
        var currentDate = date;
        var countedDays = 0;

        while (countedDays < duration)
        {
            currentDate = currentDate.AddDays( - (double)Math.Min(1, duration - countedDays));
            if (currentDate.DayOfWeek != DayOfWeek.Saturday && currentDate.DayOfWeek != DayOfWeek.Sunday)
            { // Weekday (Monday-Friday)
                countedDays++;
            }
        }
        return currentDate;
    }

    public static decimal RoundUpToNearestHalf(decimal value)
    {
        return Math.Ceiling(value * 2) / 2;
    }

    public static bool DetectCycle(ProjectWorkPackageEntity wp, HashSet<Lite<ProjectWorkPackageEntity>> visited)
    {
        var lite = wp.ToLite(wp.IsNew);
        if (visited.Contains(lite))
        {
            return true; // Cycle detected
        }

        visited.Add(lite);

        foreach (var predecessor in wp.Prerequisites.RetrieveList())
        {
            if (DetectCycle(predecessor, new HashSet<Lite<ProjectWorkPackageEntity>>(visited)))
            {
                return true;
            }
        }

        visited.Remove(lite);
        return false;
    }

    public static ProjectWorkPackageEntity SetRoute(this ProjectWorkPackageEntity node)
    {
        var parentRoute = node.Parent != null ? node.Parent.InDB(a => a.Route) : SqlHierarchyId.GetRoot();
        var lastChild = LastChild(parentRoute, node.ProjectPlan);
        node.Route = parentRoute.GetDescendant(lastChild, SqlHierarchyId.Null);
        node.SetReadonly(w => w.RouteId, node.Route.ToString().RemoveStart(1).Replace("/", "."));
        return node;
    }

    public static SqlHierarchyId LastChild(SqlHierarchyId node, Lite<ProjectPlanEntity>? projectPlan)
    {
        using (ExecutionMode.Global())
            return Database.Query<ProjectWorkPackageEntity>()
                .Where(t => t.ProjectPlan.Is(projectPlan) && (bool)(t.Route.GetAncestor(1) == node))
                .Select(c => (SqlHierarchyId?)c.Route)
                .OrderByDescending(n => n).FirstOrDefault() ?? SqlHierarchyId.Null;
    }
}


public class PlanBaselineGraph : Graph<PlanBaselineEntity>
{
    public static void Register()
    {
        new ConstructFrom<ProjectPlanEntity>(PlanBaselineOperation.NewPlanBaseLine)
        {
            Construct = (plan, arg) =>
            {
                var version = (Database.Query<PlanBaselineEntity>().Where(b => b.ProjectPlan.Is(plan)).Max(b => (int?)b.Version) ?? 0) + 1;
                return new PlanBaselineEntity
                {
                    ProjectPlan = plan.ToLite(),
                    Date = Clock.Now,
                    Version = version,
                    Name = $"Version {version}",
                };
            }
        }.Register();

        new Execute(PlanBaselineOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => 
            { 
                e.Date = Clock.Now;
            },
        }.Register();

        new Delete(PlanBaselineOperation.Delete)
        {
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}

public class ProjectWorkPackageGraph : Graph<ProjectWorkPackageEntity>
{

    public static void Register()
    {
        new ConstructFromMany<MilestoneEntity>(ProjectWorkPackageOperation.CreateMilestones)
        {
            Construct = (lites, args) =>
            {
                var projectPlan = args.GetArg<Lite<ProjectPlanEntity>>();
                var milestones = lites.RetrieveList();

                var result = new List<ProjectWorkPackageEntity>();
                foreach (var item in milestones)
                {
                    var wp = new ProjectWorkPackageEntity
                    {
                        ProjectPlan = projectPlan,
                        Milestone = item.ToLite(),
                        StartDate = item.TargetDate.ToDateTime(DateTimeKind.Utc),
                        EndDate = item.TargetDate.ToDateTime(DateTimeKind.Utc),
                        Title = item.Name,
                        Progress = item.Progress,
                        Description = item.Description,
                        EffectiveDuration = 0,
                        MinimumEffort = 0,
                        RiskDrivenEffort = 0,
                        PlannedEffort = 0,
                    }.Execute(ProjectWorkPackageOperation.Save);
                    result.Add(wp);                    
                }
                return result.Only();
            },
        }.Register();

        new Execute(ProjectWorkPackageOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) =>
            {
                var oldData = e.IsNew ? null : e.InDB(n => new { n.Parent, n.MinimumEffort, n.RiskDrivenEffort, n.PlannedEffort, n.StartDate, n.EndDate, n.Progress });
                var isNew = e.IsNew;

                if (!e.Type.HasValue)
                {
                    if (e.Parent == null)
                        e.Type = WorkPackageType.Epic;
                    else
                    {
                        var parentType = e.Parent.InDB(wp => wp.Type);
                        e.Type = parentType == WorkPackageType.Epic ? WorkPackageType.Feature : parentType == WorkPackageType.Feature ? WorkPackageType.UserStory : WorkPackageType.Task;
                    }
                }

                WorkPackageLogic.SetPlannedEffort(e);

                if (isNew)
                {
                    e.SetRoute();
                }
                else
                {
                    if (!oldData!.Parent.Is(e.Parent))
                    {
                        e.SetRoute();
                        e.Save();
                        using (var ec = new EntityCache())
                        {
                            EntityCache.Add(e);
                            WPRouteFixer.FixRoutes(e.ProjectPlan);
                        }
                    }
                }

                if (e.Milestone != null || e.StartDate.HasValue && e.EndDate.HasValue && e.StartDate == e.EndDate)
                {
                    e.WaitingDuration = 0;
                    e.EffectiveDuration = 0;
                }

                e.Save();

                if (isNew && e.Parent != null)
                {
                    var manualData = e.StartDate.HasValue && e.EndDate.HasValue;
                    var efforData = e.PlannedEffort.HasValue;
                    if (manualData || efforData)
                    {
                        var rootParent = e.RouteId!.Before('.') + '.';
                        UpdateParentsData(e, e.Parent, rootParent);
                    }
                }
                else if (!isNew)
                {
                    // update old parents
                    if (oldData!.Parent != null && !oldData.Parent.Is(e.Parent))
                    {
                        var oldRootParent = oldData.Parent.InDB(n => n.RouteId)!.Before('.') + '.';
                        UpdateParentsData(e, oldData.Parent, oldRootParent);
                    }

                    var effortData = oldData.MinimumEffort != e.MinimumEffort || oldData.RiskDrivenEffort != e.RiskDrivenEffort || oldData.PlannedEffort != e.PlannedEffort;
                    var manualData = oldData.StartDate != e.StartDate || oldData.EndDate != e.EndDate || oldData.Progress != e.Progress;

                    //update new parents
                    if (e.Parent != null && (!e.Parent.Is(oldData.Parent) || oldData.Progress != e.Progress || effortData))
                    {
                        var rootParent = e.RouteId!.Before('.') + '.';
                        UpdateParentsData(e, e.Parent, rootParent);
                    }

                    if (oldData != null && (oldData.StartDate != e.StartDate || oldData.EndDate != e.EndDate))
                    {
                        ApplyDateChangeToRelatedWorkPackages(e);
                    }
                }

                if (e.Milestone != null && e.Progress != oldData?.Progress && !(Transaction.UserData.TryGetValue("UpdateByMilestone", out var id) && id.ToString() == e.Milestone.Id.ToString()))
                {
                    Transaction.UserData["UpdateByWP"] = e.Milestone.Id.ToString();
                    var m = e.Milestone.Retrieve();
                    m.Progress = e.Progress;
                    m.Execute(MilestoneOperation.Save);
                }

                UpdatePlan(e);

                PSCServer.AddProjectPlan(e.ProjectPlan);
            },
        }.Register();

        new Execute(ProjectWorkPackageOperation.CreateSibling)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, args) =>
            {
                var sibling = args.GetArg<Lite<ProjectWorkPackageEntity>>().Retrieve();

                var parentRoute = sibling.Parent != null ? sibling.Parent.InDB(a => a.Route) : SqlHierarchyId.GetRoot();
                var nextRoute = Database.Query<ProjectWorkPackageEntity>().Where(w => w.ProjectPlan.Is(e.ProjectPlan) && w.Parent.Is(e.Parent) &&
                    (bool)(w.Route > sibling.Route)).Select(w => w.Route).OrderBy(r => r).FirstOrDefault();

                e.Route = parentRoute.GetDescendant(sibling.Route, nextRoute);
                e.SetReadonly(w => w.RouteId, e.Route.ToString().RemoveStart(1).Replace("/", "."));
                WorkPackageLogic.SetPlannedEffort(e);
                e.Save();

                if (!nextRoute.Equals(SqlHierarchyId.Null))
                {
                    using (var ec = new EntityCache())
                    {
                        EntityCache.Add(e);
                        WPRouteFixer.FixRoutes(e.ProjectPlan);
                    }
                }

                if (e.Parent != null)
                {
                    e.Save();
                    var manualData = e.StartDate.HasValue && e.EndDate.HasValue;
                    var efforData = e.PlannedEffort.HasValue;
                    if (manualData || efforData)
                    {
                        var rootParent = e.RouteId!.Before('.') + '.';
                        UpdateParentsData(e, e.Parent, rootParent);
                    }
                }
                
                UpdatePlan(e);
                PSCServer.AddProjectPlan(e.ProjectPlan);
            },
        }.Register();

        new Execute(ProjectWorkPackageOperation.Move)
        {
            Execute = (e, args) =>
            {
                var model = args.GetArg<WPMoveModel>();
                var hubKey = $"ProjectPlan{e.ProjectPlan.Id}";

                var oldParent = e.Parent;

                if (model.Sibling.IsNew)
                {
                    e.SetReadonly(w => w.Parent, null);
                    e.SetRoute();
                }
                else
                {
                    var sibling = model.Sibling.Retrieve();
                    
                    if (model.MoveTo == PSCMoveTo.Child)
                    {
                        // Move as child of the sibling node
                        var parentRoute = sibling.Route;
                        var lastChild = WorkPackageLogic.LastChild(parentRoute, e.ProjectPlan);
                        
                        e.Route = parentRoute.GetDescendant(lastChild, SqlHierarchyId.Null);
                        e.SetReadonly(w => w.RouteId, e.Route.ToString().RemoveStart(1).Replace("/", "."));
                        e.Parent = model.Sibling;
                    }
                    else
                    {
                        // Move as sibling (Before or After)
                        var parentRoute = sibling.Parent != null ? sibling.Parent.InDB(a => a.Route) : SqlHierarchyId.GetRoot();
                        var previousRoute = Database.Query<ProjectWorkPackageEntity>().Where(w => w.ProjectPlan.Is(sibling.ProjectPlan) && w.Parent.Is(sibling.Parent) &&
                            (bool)(w.Route < sibling.Route)).Select(w => w.Route).OrderByDescending(r => r).FirstOrDefault();
                        var nextRoute = Database.Query<ProjectWorkPackageEntity>().Where(w => w.ProjectPlan.Is(sibling.ProjectPlan) && w.Parent.Is(sibling.Parent) &&
                            (bool)(w.Route > sibling.Route)).Select(w => w.Route).OrderBy(r => r).FirstOrDefault();

                        e.Route = model.MoveTo == PSCMoveTo.After ? parentRoute.GetDescendant(sibling.Route, nextRoute) : parentRoute.GetDescendant(previousRoute, sibling.Route);
                        e.SetReadonly(w => w.RouteId, e.Route.ToString().RemoveStart(1).Replace("/", "."));
                        e.Parent = sibling.Parent;
                    }
                }
                e.Save();

                using (var ec = new EntityCache())
                {
                    EntityCache.Add(e);
                    WPRouteFixer.FixRoutes(e.ProjectPlan);
                }

                if (oldParent != null)
                {
                    var oldRootParent = oldParent.InDB(n => n.RouteId)!.Before('.') + '.';
                    UpdateParentsData(e, oldParent, oldRootParent);
                }

                if (e.Parent != null)
                {
                    var newRootParent = e.RouteId!.Before('.') + '.';
                    UpdateParentsData(e, e.Parent, newRootParent);
                }

                UpdatePlan(e);
                PSCServer.AddProjectPlan(e.ProjectPlan);
            },
        }.Register();

        new Execute(ProjectWorkPackageOperation.Generate)
        {
            Execute = (e, _) =>
            {
                var tempate = e.ReportTemplate()?.Template ?? WorkPackageLogic.WorkPackageReportTemplate ?? throw new InvalidOperationException(WorkPackageMessage.WorkPackageTemplateNotFound.NiceToString());

                var file = tempate.CreateReportFileContent(e, model: new WorkPackageWordModel(e));
                e.GeneratedFile = new FilePathEmbedded(WorkPackageFileType.ReportFile, file.FileName, file.Bytes);
                e.Save();


                PSCServer.AddProjectPlan(e.ProjectPlan);
            },
        }.Register();

        new Delete(ProjectWorkPackageOperation.Delete)
        {
            Delete = (e, _) =>
            {
                var deletingItems = Database.Query<ProjectWorkPackageEntity>()
                    .Where(w => w.ProjectPlan.Is(e.ProjectPlan) && w.RouteId!.StartsWith(e.RouteId!)).OrderByDescending(w => w.Route)
                    .ToList();

                Database.MListQuery((ProjectWorkPackageEntity wp) => wp.Prerequisites)
                    .Where(p => deletingItems.Any(di => di.Is(p.Element)))
                    .UnsafeDeleteMList();

                var changedBy = e.ProjectPlan.InDB(pp => pp.PlanUpdatedBy);
                if (deletingItems.Any(wp => wp.ToLite().Is(changedBy)))
                    e.ProjectPlan.InDB().UnsafeUpdate(pp => pp.PlanUpdatedBy, pp => null);

                deletingItems.ForEach(w => w.Delete());

                using (var ec = new EntityCache())
                {
                    EntityCache.Add(e);
                    WPRouteFixer.FixRoutes(e.ProjectPlan);
                }

                if (e.Parent != null)
                {
                    var rootParent = e.RouteId!.Before('.') + '.';
                    UpdateParentsData(e, e.Parent, rootParent);
                }

                e.ProjectPlan.InDB().UnsafeUpdate(p => p.PlanUpdatedOn, p => Clock.Now);
                PSCServer.AddProjectPlan(e.ProjectPlan);
            },

        }.Register();
    }

    private static void UpdatePlan(ProjectWorkPackageEntity e)
    {
        e.ProjectPlan.InDB().UnsafeUpdate()
            .Set(p => p.PlanUpdatedOn, p => Clock.Now)
            .Set(p => p.PlanUpdatedBy, p => e.ToLite())
            .Execute();
    }

    private static void UpdateParentDataRecursively(Lite<ProjectWorkPackageEntity> parent,
        Dictionary<PrimaryKey, ProjectWorkPackageEntity> workPackageLookup,
        Dictionary<PrimaryKey, List<ProjectWorkPackageEntity>> childrenLookup)
    {
        var item = workPackageLookup.GetOrThrow(parent.Id);

        if (childrenLookup.TryGetValue(parent.Id, out var children))
        {
            var startDate = children.Min(s => s.StartDate);
            var endDate = children.Max(s => s.EndDate);
            var sumProgress = children.Sum(s => s.Progress * Math.Max(0.000001M, s.EffectiveDuration));
            var effectiveDuration = children.Sum(s => Math.Max(0.000001M, s.EffectiveDuration));
            var progress = effectiveDuration > 0 ? sumProgress / effectiveDuration : 0;

            var meSum = children.Sum(s => s.MinimumEffort);
            var reSum = children.Sum(s => s.RiskDrivenEffort);
            var peSum = children.Sum(s => s.PlannedEffort);

            item.MinimumEffort = children.Any(c => c.MinimumEffort.HasValue) ? meSum : null; 
            item.RiskDrivenEffort = children.Any(c => c.RiskDrivenEffort.HasValue) ? reSum : null;
            item.PlannedEffort = children.Any(c => c.PlannedEffort.HasValue) ? peSum : null;

            item.StartDate = startDate;
            item.EndDate = endDate;
            item.WaitingDuration = 0;
            item.Progress = progress;

            if(startDate.HasValue && endDate.HasValue)
                item.EffectiveDuration = WorkPackageLogic.WorkingDaysBetween(startDate.Value, endDate.Value);

            item.AssignedTo = null;
        }

        if (item.Parent != null)
            UpdateParentDataRecursively(item.Parent, workPackageLookup, childrenLookup);
    }

    private static void UpdateParentsData(ProjectWorkPackageEntity e, Lite<ProjectWorkPackageEntity> parent, string rootParentRoutId)
    {
        var allWorkPackages = Database.Query<ProjectWorkPackageEntity>().Where(s => s.ProjectPlan.Is(e.ProjectPlan) && s.RouteId!.StartsWith(rootParentRoutId)).ToList();
        var workPackageLookup = allWorkPackages.ToDictionary(wp => wp.Id);
        var childrenLookup = allWorkPackages.Where(l => l.Parent != null).GroupBy(l => l.Parent!.Id)
            .ToDictionary(g => g.Key, g => g.ToList());
        UpdateParentDataRecursively(parent, workPackageLookup, childrenLookup);
        allWorkPackages.Where(l => !l.Is(e)).SaveList();
    }

    private static void UpdateRelated(ProjectWorkPackageEntity workPackage,
                                         Dictionary<PrimaryKey, ProjectWorkPackageEntity> workPackageLookup,
                                         Dictionary<PrimaryKey, List<ProjectWorkPackageEntity>> dependentLookup,
                                         Dictionary<PrimaryKey, List<ProjectWorkPackageEntity>> childrenLookup,
                                         HashSet<PrimaryKey> updatedWorkPackages)
    {
        if (updatedWorkPackages.Contains(workPackage.Id))
            return;

        updatedWorkPackages.Add(workPackage.Id);

        if (!workPackage.StartDate.HasValue || !workPackage.EndDate.HasValue)
            return;

        if (dependentLookup.TryGetValue(workPackage.Id, out var dependents))
            foreach (var dependent in dependents)
            {
                var maxPrerequisiteEndDate = dependent.Prerequisites.Select(pre => workPackageLookup.GetOrThrow(pre.Id).EndDate).Max()!.Value;
                if (dependent.WaitingDuration > 0)
                    maxPrerequisiteEndDate = WorkPackageLogic.PlusWorkingDays(maxPrerequisiteEndDate, dependent.WaitingDuration);
                if (dependent.StartDate.HasValue && dependent.EndDate.HasValue && maxPrerequisiteEndDate != dependent.StartDate)
                {
                    dependent.EffectiveDuration = WorkPackageLogic.WorkingDaysBetween(dependent.StartDate.Value, dependent.EndDate.Value);
                    dependent.StartDate = maxPrerequisiteEndDate;
                    dependent.EndDate = WorkPackageLogic.PlusWorkingDays(maxPrerequisiteEndDate, dependent.EffectiveDuration);
                    UpdateRelated(dependent, workPackageLookup, dependentLookup, childrenLookup, updatedWorkPackages);
                }
            }

        if (childrenLookup.TryGetValue(workPackage.Id, out var children))
        {
            var minDate = children.Min(a => a.StartDate);

            foreach (var child in children)
            {
                var affected = false;
                if (child.StartDate < workPackage.StartDate || child.StartDate == minDate && child.StartDate != workPackage.StartDate)
                {
                    child.StartDate = workPackage.StartDate;
                    child.EndDate = WorkPackageLogic.PlusWorkingDays(workPackage.StartDate.Value, child.EffectiveDuration);
                    affected = true;
                }

                if (child.EndDate > workPackage.EndDate)
                {
                    child.EndDate = workPackage.EndDate;
                    child.StartDate = WorkPackageLogic.MinusWorkingDays(workPackage.EndDate.Value, child.EffectiveDuration);
                    affected = true;
                }

                if (affected)
                    UpdateRelated(child, workPackageLookup, dependentLookup, childrenLookup, updatedWorkPackages);
            }
        }

        if (workPackage.Parent == null)
            return;

        var parent = workPackageLookup.GetOrThrow(workPackage.Parent.Id);

        if (!childrenLookup.TryGetValue(parent.Id, out var childWorkPackages)) return;

        var childMinDate = childWorkPackages.Select(c => c.StartDate).NotNull().Min();
        var childMaxDate = childWorkPackages.Select(c => c.EndDate).NotNull().Max();
        if(childMinDate != parent.StartDate || childMaxDate != parent.EndDate || parent.WaitingDuration != 0)
        {
            parent.StartDate = childMinDate;
            parent.EndDate = childMaxDate;
            parent.WaitingDuration = 0;
            UpdateRelated(parent, workPackageLookup, dependentLookup, childrenLookup, updatedWorkPackages);
        }
    }

    private static void ApplyDateChangeToRelatedWorkPackages(ProjectWorkPackageEntity workPackage)
    {
        var allWorkPackages = Database.Query<ProjectWorkPackageEntity>().Where(s => s.ProjectPlan.Is(workPackage.ProjectPlan)).ToList();
        var workPackageLookup = allWorkPackages.ToDictionary(wp => wp.Id);
        var childrenLookup = allWorkPackages.Where(l => l.Parent != null).GroupBy(l => l.Parent!.Id)
            .ToDictionary(g => g.Key, g => g.ToList());
        var dependentLookup = allWorkPackages.SelectMany(l => l.Prerequisites, (d, p) => new { Dependent = d, Prerequisite = p })
            .GroupBy(n => n.Prerequisite.Id)
            .ToDictionary(g => g.Key, g => g.Select(n => n.Dependent).ToList());

        if(workPackage.Prerequisites.Count > 0)
        {
            var maxPrerequisiteEndDate = workPackage.Prerequisites.Select(pre => workPackageLookup.GetOrThrow(pre.Id).EndDate).Max()!.Value;
            if (workPackage.StartDate.HasValue && maxPrerequisiteEndDate != workPackage.StartDate)
                workPackage.WaitingDuration = (int)(workPackage.StartDate.Value - maxPrerequisiteEndDate).TotalDays;
            else
                workPackage.WaitingDuration = 0;
        } 
        else
            workPackage.WaitingDuration = 0;

        HashSet<PrimaryKey> updatedWorkPackages = [];

        UpdateRelated(workPackage, workPackageLookup, dependentLookup, childrenLookup, updatedWorkPackages);

        allWorkPackages.Where(l => updatedWorkPackages.Contains(l.Id)).SaveList();
    }


}


public class WorkPackageWordModel : WordModel<ProjectWorkPackageEntity>
{
    public WorkPackageWordModel(ProjectWorkPackageEntity e) : base(e)
    {
    }

    public static IEnumerable<OpenXmlElement> HtmlToWord(string html, WordTemplateParameters p)
    {
        return HtmlToWordConverter.HtmlToWord(html, p);
    }
}


public static class WPRouteFixer
{
    public static void FixRoutes(Lite<ProjectPlanEntity>? projectPlan)
    {
        var nodes = Database.Query<ProjectWorkPackageEntity>().Where(w => w.ProjectPlan.Is(projectPlan)).OrderBy(w => w.Route).ToList();

        var list = nodes.Select(node => new ProjectWPNodeInfo { Lite = node.ToLite(), Parent = node.Parent, OldRoute = node.Route }).ToList();

        var parentDic = list.ToDictionary(l => l.Lite);

        var tree = TreeHelper.ToTreeC(list, i => i.Parent != null ? parentDic.GetOrThrow(i.Parent!) : null);

        SetHierarhyId(tree, SqlHierarchyId.GetRoot());

        var changed = new List<ProjectWPNodeInfo>();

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

    static void SetHierarhyId(ObservableCollection<Node<ProjectWPNodeInfo>> tree, SqlHierarchyId newParent)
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

    static void GetChanged(ObservableCollection<Node<ProjectWPNodeInfo>> tree, List<ProjectWPNodeInfo> list)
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

internal class ProjectWPNodeInfo
{
    public Lite<ProjectWorkPackageEntity> Lite { get; set; }
    public Lite<ProjectWorkPackageEntity>? Parent { get; set; }
    public SqlHierarchyId OldRoute { get; set; }
    public SqlHierarchyId NewRoute { get; set; }
}

