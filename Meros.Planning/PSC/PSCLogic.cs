using DocumentFormat.OpenXml.Spreadsheet;
using Meros.Planning.WBS;
using Meros.Project;
using Microsoft.SqlServer.Types;
using System.Collections.ObjectModel;

namespace Meros.Planning.PSC;

public static class PSCLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectScopeEditingEntity>()
                .WithDelete(ProjectScopeEditingOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.StartTime,
                    e.Target,
                    e.SignalRConnectionID
                });

            sb.Include<ProjectGoalEntity>()
                .WithVirtualMList(e => e.KeyResults, kr => kr.Goal)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.UniqID,
                    e.RouteId,
                    e.Title,
                    e.Project,
                });
            ProjectGoalGraph.Register();

            sb.Include<GoalKeyResultEntity>()
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Goal,
                      e.Name
                  });
            GoalKeyResultGraph.Register();

            if (sb.WebServerBuilder != null)
            {
                GoalServer.Start(sb.WebServerBuilder.WebApplication);
            }
        }
    }

    public static SqlHierarchyId LastChild(SqlHierarchyId node, Lite<ProjectEntity> project)
    {
        using (ExecutionMode.Global())
            return Database.Query<ProjectGoalEntity>()
                .Where(t => t.Project.Is(project) && (bool)(t.Route.GetAncestor(1) == node))
                .Select(c => (SqlHierarchyId?)c.Route)
                .OrderByDescending(n => n).FirstOrDefault() ?? SqlHierarchyId.Null;
    }

    public static ProjectGoalEntity SetRoute(this ProjectGoalEntity node)
    {
        var parentRoute = node.Parent != null ? node.Parent.InDB(a => a.Route) : SqlHierarchyId.GetRoot();
        var lastChild = LastChild(parentRoute, node.Project);
        node.Route = parentRoute.GetDescendant(lastChild, SqlHierarchyId.Null);

        return node;
    }

    public class ProjectGoalGraph : Graph<ProjectGoalEntity>
    {
        public static void Register()
        {
            new Execute(ProjectGoalOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    if (e.IsNew)
                    {
                        e.SetRoute();
                        e.SetReadonly(w => w.RouteId, e.Route.ToString().RemoveStart(1).Replace("/", "."));
                    }

                    using (OperationLogic.AllowSave<GoalKeyResultEntity>())
                        e.Save();
                },
            }.Register();

            new Execute(ProjectGoalOperation.RefreshId)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    using (var ec = new EntityCache())
                    using (OperationLogic.AllowSave<GoalKeyResultEntity>())
                    {
                        EntityCache.Add(e);
                        RouteFixer.FixRoutes<ProjectGoalEntity>(e.Project);
                    }
                },
            }.Register();

            new Delete(ProjectGoalOperation.Delete)
            {
                Delete = (e, _) => 
                {
                    Database.Query<ProjectGoalEntity>()
                        .Where(w => w.Project.Is(e.Project) && w.RouteId!.StartsWith(e.RouteId!)).OrderByDescending(w => w.Route)
                        .ToList()
                        .ForEach(w => w.Delete());
                },
            }.Register();
        }
    }

    public class GoalKeyResultGraph : Graph<GoalKeyResultEntity>
    {
        public static void Register()
        {
            new Execute(GoalKeyResultOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => { },
            }.Register();

            new Delete(GoalKeyResultOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }
}


public static class RouteFixer
{
    public static void FixRoutes<T>(Lite<ProjectEntity> project) where T : Entity, IProjectScope
    {
        var nodes = Database.Query<T>().Where(w => w.Project.Is(project)).OrderBy(w => w.Route).ToList();

        var list = nodes.Select(node => new ProjectScopeNodeInfo { Lite = node.ToLite(), Parent = node.Parent, OldRoute = node.Route }).ToList();

        var parentDic = list.ToDictionary(l => l.Lite);

        var tree = TreeHelper.ToTreeC(list, i => i.Parent != null ? parentDic.GetOrThrow(i.Parent!) : null);

        SetHierarhyId(tree, SqlHierarchyId.GetRoot());

        var changed = new List<ProjectScopeNodeInfo>();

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

    static void SetHierarhyId(ObservableCollection<Node<ProjectScopeNodeInfo>> tree, SqlHierarchyId newParent)
    {
        var max = SqlHierarchyId.Null;

        foreach (var item in tree)
        {
            var n = item.Value;
            var newRoute = newParent.GetDescendant(max, SqlHierarchyId.Null);
            n.NewRoute = newRoute;
            max = newRoute;
            SetHierarhyId(item.Children, n.NewRoute);
        }
    }

    static void GetChanged(ObservableCollection<Node<ProjectScopeNodeInfo>> tree, List<ProjectScopeNodeInfo> list)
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

internal class ProjectScopeNodeInfo
{
    public Lite<IProjectScope> Lite { get; set; }
    public Lite<IProjectScope>? Parent { get; set; }
    public SqlHierarchyId OldRoute { get; set; }
    public SqlHierarchyId NewRoute { get; set; }
}


