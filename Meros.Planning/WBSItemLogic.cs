using DocumentFormat.OpenXml.Spreadsheet;
using Meros.Project;
using Meros.Tasks;
using Microsoft.SqlServer.Types;
using Microsoft.VisualStudio.Services.Common;
using Signum.Authorization;
using System;
using System.Collections.ObjectModel;
using static Meros.Planning.WBSItemLogic;

namespace Meros.Planning;

public static class WBSItemLogic
{

    [AutoExpressionField]
    public static IQueryable<WBSItemEntity> WBSItems(this ProjectEntity e) =>
        As.Expression(() => Database.Query<WBSItemEntity>().Where(a => a.Project.Is(e)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<WBSItemEntity>()
                .WithExpressionFrom((ProjectEntity p) => p.WBSItems())
                //.WithUniqueIndex((WBSItemEntity e) => new { e.Project, e.Route }, e => e.Route.HasValue)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Code,
                    e.DeliveryItem,
                    e.Project,
                });
        }

        WBSGraph.Register();
    }

    public static SqlHierarchyId LastChild(SqlHierarchyId node, Lite<ProjectEntity> project)
    {
        using (ExecutionMode.Global())
            return Database.Query<WBSItemEntity>()
                 .Where(t => t.Project.Is(project) && (bool)(t.Route.GetAncestor(1) == node))
                .Select(c => (SqlHierarchyId?)c.Route)
                .OrderByDescending(n => n).FirstOrDefault() ?? SqlHierarchyId.Null;
    }

    public static WBSItemEntity SetRoute(this WBSItemEntity wbs)
    {
        var parentRoute = wbs.Parent != null ? wbs.Parent.InDB(a => a.Route) : SqlHierarchyId.GetRoot();
        var lastChild = LastChild(parentRoute, wbs.Project);
        wbs.Route = parentRoute.GetDescendant(lastChild, SqlHierarchyId.Null);

        return wbs;
    }

    public static bool AddWBSItem(WBSItemRequest request)
    {
        var newItem = new WBSItemEntity();

        if (request.Node == null)
        {
            newItem.Project = request.Project;
            newItem.Parent = null;
            newItem.DeliveryItem = request.Position.ToString();
            newItem.SetRoute();
        }
        else
        {
            var wbs = request.Node.Retrieve();

            var parentRoute = wbs.Parent != null ? wbs.Parent.InDB(a => a.Route) : SqlHierarchyId.GetRoot();
            var previousRoute = Database.Query<WBSItemEntity>().Where(w => w.Project.Is(wbs.Project) && w.Parent.Is(wbs.Parent) &&
                (bool)(w.Route < wbs.Route)).Select(w => w.Route).OrderByDescending(r => r).FirstOrDefault();
            var nextRoute = Database.Query<WBSItemEntity>().Where(w => w.Project.Is(wbs.Project) && w.Parent.Is(wbs.Parent) &&
                (bool)(w.Route > wbs.Route)).Select(w => w.Route).OrderBy(r => r).FirstOrDefault();
            var lastChild = LastChild(wbs.Route, wbs.Project);

            newItem.Project = wbs.Project;
            newItem.Parent = request.Position == NewItemPosition.Child ? wbs.ToLite() : wbs.Parent;
            newItem.DeliveryItem = request.Position.ToString();

            if(request.Position == NewItemPosition.SiblingBefore)
                newItem.Route = parentRoute.GetDescendant(previousRoute, wbs.Route);
            else if(request.Position == NewItemPosition.SiblingAfter)
                newItem.Route = parentRoute.GetDescendant(wbs.Route, nextRoute);
            else if(request.Position == NewItemPosition.Child)
                newItem.Route = wbs.Route.GetDescendant(lastChild, SqlHierarchyId.Null);
        }

        using (OperationLogic.AllowSave<WBSItemEntity>())
        {
            newItem.SetReadonly(w => w.Code, newItem.Route.ToString().RemoveStart(1).Replace("/", "."));
            newItem.Save();

            using (var ec = new EntityCache())
            {
                EntityCache.Add(newItem);
                WBSRouteFixer.FixRoutes(request.Project);
            }
        }

        return true;
    }

    public class WBSGraph : Graph<WBSItemEntity>
    {
        public static void Register()
        {
            new Execute(WBSItemOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {                    
                    if(e.IsNew)
                    {
                        e.SetRoute();
                        e.SetReadonly(w => w.Code, e.Route.ToString().RemoveStart(1).Replace("/", "."));
                    }
                    else
                    {
                        var oldParent = e.InDB(w => w.Parent);
                        if (!e.Parent.Is(oldParent))
                        {
                            e.Save();
                        
                            using (var ec = new EntityCache())
                            {
                                EntityCache.Add(e);
                                WBSRouteFixer.FixRoutes(e.Project);
                            }
                        }

                    }
                },
            }.Register();

            new Delete(WBSItemOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    Database.Query<WBSItemEntity>()
                        .Where(w => w.Project.Is(e.Project) && w.Code!.StartsWith(e.Code!)).OrderByDescending(w => w.Route)
                        .ToList()
                        .ForEach(w => w.Delete());
                    using (OperationLogic.AllowSave<WBSItemEntity>())
                    {
                        WBSRouteFixer.FixRoutes(e.Project);
                    }
                },
            }.Register();
        }

    }
}

public static class WBSRouteFixer
{
    public static void FixRoutes(Lite<ProjectEntity> project)
    {
        var wbs = Database.Query<WBSItemEntity>().Where(w => w.Project.Is(project)).OrderBy(w => w.Route).ToList();
        
        var list = wbs.Select(w => new ItemInfo { Lite = w.ToLite(), Parent = w.Parent, OldRoute = w.Route }).ToList();

        var parentDic = list.ToDictionary(l => l.Lite);

        var tree = TreeHelper.ToTreeC(list, i => i.Parent != null ? parentDic.GetOrThrow(i.Parent!) : null);

        SetHierarhyId(tree, SqlHierarchyId.GetRoot());

        var changed = new List<ItemInfo>();

        GetChanged(tree, changed);

        var dic = changed.ToDictionary(l => l.Lite.Id, l => l.NewRoute);

        var updateList  = wbs.Where(w => dic.ContainsKey(w.Id)).ToList();

        foreach (var item in updateList)
        {
            item.Route = dic.GetOrThrow(item.Id);
            item.Code = dic.GetOrThrow(item.Id).ToString().RemoveStart(1).Replace("/", ".");
            item.Save();
        }        
    }

    static void SetHierarhyId(ObservableCollection<Node<ItemInfo>> tree, SqlHierarchyId newParent)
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

    static void GetChanged(ObservableCollection<Node<ItemInfo>> tree, List<ItemInfo> list)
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

internal class ItemInfo
{
    public Lite<WBSItemEntity> Lite { get; set; }
    public Lite<WBSItemEntity>? Parent { get; set; }
    public SqlHierarchyId OldRoute { get; set; }
    public SqlHierarchyId NewRoute { get; set; }
}

public class WBSItemRequest
{
    public Lite<WBSItemEntity>? Node { get; set; }
    public Lite<ProjectEntity> Project { get; set; }
    public NewItemPosition Position { get; set; }
}
