using Meros.Planning.PSC;
using Meros.Project;
using Microsoft.SqlServer.Types;
using Signum.API;
using Signum.Authorization.Rules;
using Signum.Authorization;
using Signum.Utilities.DataStructures;

namespace Meros.Planning.WorkPackage;

public static class WorkPackageLogic
{
    [AutoExpressionField]
    public static WorkPackageConfigurationEntity? WorkPackageConfiguration(this ProjectEntity e) =>
        As.Expression(() => Database.Query<WorkPackageConfigurationEntity>().SingleOrDefault(a => a.Project.Is(e)));

    [AutoExpressionField]
    public static IQueryable<ProjectWorkPackageEntity> Children(this ProjectWorkPackageEntity e) =>
        As.Expression(() => Database.Query<ProjectWorkPackageEntity>().Where(wp => wp.RouteId!.StartsWith(e.RouteId!)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectWorkPackageEntity>()
                .WithExpressionTo(wp => wp.Children())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.RouteId,
                    e.Title,
                    e.Project,
                });
            ProjectWorkPackageGraph.Register();

            sb.Include<WorkPackageConfigurationEntity>()
                  .WithExpressionFrom((ProjectEntity p) => p.WorkPackageConfiguration())
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Project,
                      e.StartDate,
                      e.WorkingDaysPerWeek,
                      e.WeeksPerSprint,
                      e.PlanTolerance
                  });
            WorkPackageConfigurationGraph.Register();

            new Graph<ProjectEntity>.Execute(ProjectWorkPackageOperation.SavePlanning)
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
                        .Execute();
                    }
                },
            }.Register();
        }
    }


    public class WorkPackageConfigurationGraph : Graph<WorkPackageConfigurationEntity>
    {
        public static void Register()
        {
            new Construct(WorkPackageConfigurationOperation.Create)
            {
                Construct = (_) => new WorkPackageConfigurationEntity { },
            }.Register();

            new Execute(WorkPackageConfigurationOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Delete(WorkPackageConfigurationOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }

    public static bool DetectCycle(ProjectWorkPackageEntity wp, HashSet<Lite<ProjectWorkPackageEntity>> visited)
    {
        var lite = wp.ToLite(wp.IsNew);
        if (visited.Contains(lite))
        {
            return true; // Cycle detected
        }

        visited.Add(lite);

        foreach (var predecessor in wp.Prerequisites)
        {
            if (DetectCycle(predecessor.Retrieve(), new HashSet<Lite<ProjectWorkPackageEntity>>(visited))) 
            {
                return true;
            }
        }

        visited.Remove(lite);
        return false;
    }

    public class ProjectWorkPackageGraph : Graph<ProjectWorkPackageEntity>
    {
        public static void Register()
        {
            new Execute(ProjectWorkPackageOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    var oldData = e.IsNew ? null : e.InDB(n => new { n.Parent, n.MinimumEffort, n.RiskDrivenEffort, n.PlannedEffort });
                    var isNew = e.IsNew;

                    if (e.MinimumEffort.HasValue && e.RiskDrivenEffort.HasValue)
                    {
                        var riskWeight = e.Project.RetrieveFromCache().WorkPackageConfiguration()?.RiskDrivenEffortWeight ?? 0.5M;
                        var minimumWeight = 1 - riskWeight;
                        e.PlannedEffort = e.MinimumEffort.Value * minimumWeight + e.RiskDrivenEffort.Value * riskWeight;
                    }
                    else
                        e.PlannedEffort = null;
                    
                    e.HandleSave();

                    if (e.Parent != null)
                        Database.Query<ProjectWorkPackageEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).UnsafeUpdate(wp => wp.AssignedTo, wp => null);

                    if (isNew)
                    {
                        if (e.Parent != null)
                        {
                            e.Save();

                            var parents = Database.Query<ProjectWorkPackageEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateParentEffort(item);
                            }
                        }
                    }
                    else
                    {
                        if (oldData!.MinimumEffort != e.MinimumEffort || oldData.RiskDrivenEffort != e.RiskDrivenEffort || oldData.PlannedEffort != e.PlannedEffort)
                        {
                            e.StartDate = null;
                            e.EndDate = null;
                        }

                        if (oldData!.Parent != null && !oldData!.Parent.Is(e.Parent))
                        {
                            e.Save();
                            var parents = Database.Query<ProjectWorkPackageEntity>().Where(s => s.Project.Is(e.Project) && oldData.Parent!.InDB(p => p.RouteId)!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateParentEffort(item);
                            }
                        }

                        if (e.Parent != null && (oldData.MinimumEffort != e.MinimumEffort || oldData.RiskDrivenEffort != e.RiskDrivenEffort || oldData.PlannedEffort != e.PlannedEffort || !e.Parent.Is(oldData.Parent)))
                        {
                            
                            e.Save();
                            var parents = Database.Query<ProjectWorkPackageEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                            foreach (var item in parents)
                            {
                                UpdateParentEffort(item);
                            }
                        }
                    }
                },
            }.Register();

            new Execute(ProjectWorkPackageOperation.CreateSibling)
            {
                Execute = (e, args) =>
                {
                    var sibling = args.GetArg<Lite<ProjectWorkPackageEntity>>().Retrieve();
                    e.HandleCreateSibling(sibling);
                },
            }.Register();

            new Execute(ProjectWorkPackageOperation.Move)
            {
                Execute = (e, args) =>
                {
                    var model = args.GetArg<PSCMoveModel>();
                    e.HandleMove(model);
                },
            }.Register();

            new Delete(ProjectWorkPackageOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    e.HandleDelete();
                    if (e.Parent != null)
                    {
                        var parents = Database.Query<ProjectWorkPackageEntity>().Where(s => !s.Is(e) && s.Project.Is(e.Project) && e.RouteId!.StartsWith(s.RouteId!)).OrderByDescending(s => s.Route.GetLevel()).ToList();

                        foreach (var item in parents)
                        {
                            UpdateParentEffort(item);
                        }
                    }
                },

            }.Register();
        }

        private static void UpdateParentEffort(ProjectWorkPackageEntity item)
        {
            var children = Database.Query<ProjectWorkPackageEntity>().Where(s => s.Parent.Is(item)).Select(s => new { s.MinimumEffort, s.RiskDrivenEffort, s.PlannedEffort }).ToList();
            var meSum = children.Sum(s => s.MinimumEffort) ?? 0;
            var reSum = children.Sum(s => s.RiskDrivenEffort) ?? 0;
            var peSum = children.Sum(s => s.PlannedEffort) ?? 0;
            if (meSum != item.MinimumEffort || reSum != item.RiskDrivenEffort || peSum != item.PlannedEffort)
            {
                item.InDB().UnsafeUpdate()
                    .Set(w => w.MinimumEffort, w => meSum)
                    .Set(w => w.RiskDrivenEffort, w => reSum)
                    .Set(w => w.PlannedEffort, w => peSum)
                    .Execute();
            }
        }
    }
}

class AllocationInfo
{
    public Lite<RoleEntity> role;
    public Lite<ProjectWorkPackageEntity> workPackage;
    public int week;
    public decimal amount;
}

