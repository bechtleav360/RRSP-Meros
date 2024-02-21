using Meros.Project;
using Microsoft.SqlServer.Types;
using Signum.API;
using Signum.Entities;
using Signum.Files;
using Signum.Translation.Instances;
using System.Collections.ObjectModel;

namespace Meros.Planning.PSC;

public static class PSCLogic
{
    static Func<FileEmbedded?> getExcelTemplate = null!;
    public static FileEmbedded? ExcelTemplate
    {
        get { return getExcelTemplate(); }
    }

    public static void Start(SchemaBuilder sb, Func<FileEmbedded?> getExcelTemplateConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            getExcelTemplate = getExcelTemplateConfig;

            if (sb.WebServerBuilder != null)
            {
                ReflectionServer.RegisterLike(typeof(PSCMessage), () => true);
                PSCServer.Start(sb.WebServerBuilder.WebApplication);
            }

            GoalLogic.Start(sb);
            RequirementLogic.Start(sb);
            AssumptionLogic.Start(sb);
            ConstrainLogic.Start(sb);
            ServiceLogic.Start(sb);
        }
    }

    public static SqlHierarchyId LastChild<T>(SqlHierarchyId node, Lite<ProjectEntity>? project) where T : Entity, IProjectScope
    {
        using (ExecutionMode.Global())
            return Database.Query<T>()
                .Where(t => t.Project.Is(project) && (bool)(t.Route.GetAncestor(1) == node))
                .Select(c => (SqlHierarchyId?)c.Route)
                .OrderByDescending(n => n).FirstOrDefault() ?? SqlHierarchyId.Null;
    }

    public static T SetRoute<T>(this T node) where T : Entity, IProjectScope
    {
        var parentRoute = node.Parent != null ? node.Parent.InDB(a => a.Route) : SqlHierarchyId.GetRoot();
        var lastChild = LastChild<T>(parentRoute, node.Project);
        node.Route = parentRoute.GetDescendant(lastChild, SqlHierarchyId.Null);
        node.SetReadonly(w => w.RouteId, node.Route.ToString().RemoveStart(1).Replace("/", "."));
        return node;
    }

    public static void HandleSave<T>(this T node) where T : Entity, IProjectScope
    {
        var hubKey = $"{TypeLogic.GetCleanName(node.GetType())}{node.Project?.Id}";
        List<string> parentIds = [node.Parent?.Id.ToString() ?? "Null"];
        if (node.IsNew)
        {
            node.SetRoute();
            if(node.Parent != null)
                parentIds.Add(node.Parent.InDB(n => n.Parent)?.Id.ToString() ?? "Null");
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
                    RouteFixer.FixRoutes<T>(node.Project);
                }
                parentIds.Add(oldParent?.Id.ToString() ?? "Null");
            }
        }
        var pd = (Dictionary<string, List<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, List<string>>());
        pd.Add(hubKey, parentIds);
    }

    public static void HandleDelete<T>(this T node) where T : Entity, IProjectScope
    {
        Database.Query<T>()
            .Where(w => w.Project.Is(node.Project) && w.RouteId!.StartsWith(node.RouteId!)).OrderByDescending(w => w.Route)
            .ToList()
            .ForEach(w => w.Delete());
        using (var ec = new EntityCache())
        {
            EntityCache.Add(node);
            RouteFixer.FixRoutes<T>(node.Project);
        }

        var pd = (Dictionary<string, List<string>>)Transaction.UserData.GetOrCreate("ParentDic", () => new Dictionary<string, List<string>>());
        List<string> parentIds = [node.Parent?.Id.ToString() ?? "Null"];
        if (node.Parent != null)
            parentIds.Add(node.Parent.InDB(n => n.Parent)?.Id.ToString() ?? "Null");

        pd.Add($"{TypeLogic.GetCleanName(node.GetType())}{node.Project?.Id}", parentIds);
    }
}

public static class RouteFixer
{
    public static void FixRoutes<T>(Lite<ProjectEntity>? project) where T : Entity, IProjectScope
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


