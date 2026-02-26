using Meros.Project;
using Meros.Project.Orders;
using Meros.Project.Portfolio;
using Meros.Project.Program;
using Meros.Tasks;
using Meros.WorkLogs;
using Meros.WorkLogs.Documents;
using Microsoft.SqlServer.Types;
using Signum.Authorization;
using System.Collections.Frozen;

namespace Meros.WorkLogs.Scripts;

public static class BillingScriptLogic
{
    [AutoExpressionField]
    public static BillingScriptEntity? BillingScript(this IDomainEntity e) => As.Expression(() =>
        Database.Query<BillingScriptEntity>().SingleOrDefaultEx(bs => bs.Domain.Is(e)));

    [AutoExpressionField]
    public static IQueryable<BillingRuleEntity> BillingRules(this IDomainEntity p) =>
        As.Expression(() => Database.Query<BillingRuleEntity>().Where(rule => rule.BillingScript.Entity.Domain.Is(p)));

    [AutoExpressionField]
    public static IQueryable<BillingRuleEntity> BillingRules(this OrderPositionEntity p) =>
        As.Expression(() => Database.Query<BillingRuleEntity>().Where(rule => rule.ThenOrderPosition.Is(p)));

    [AutoExpressionField]
    public static IQueryable<BillingRuleEntity> BillingRules(this TaskEntity task) =>
        As.Expression(() => Database.Query<BillingRuleEntity>().Where(rule => rule.IfTask.Is(task)));

    [AutoExpressionField]
    public static IQueryable<BillingRuleEntity> BillingRules(this BillableUserGroupEntity gr) =>
        As.Expression(() => Database.Query<BillingRuleEntity>().Where(rule => rule.IfUserGroup.Is(gr)));


    [AutoExpressionField]
    public static IQueryable<BillingRuleEntity> BillingRules(this TaskLabelEntity label) =>
        As.Expression(() => Database.Query<BillingRuleEntity>().Where(rule => rule.BillingScript.Entity.Domain.Is(label.Domain) && rule.IfLabels.Any(l => l.Is(label))));

    static readonly Expression<Func<WorkLogEntity, BillingRuleEntity?>> ApplicableRuleExpressionWorkLog = wl =>
        wl.Task.Entity.Domain.Entity.BillingRules().Where(r => r.Matches(wl.Task.Entity, wl.User)).OrderBy(a => a.Order).FirstOrDefault();
    [ExpressionField(nameof(ApplicableRuleExpressionWorkLog))]
    public static BillingRuleEntity? ApplicableRule(this WorkLogEntity wl)
    {
        return ApplicableRule(wl.Task!.Retrieve(), wl.User);
    }

    static Expression<Func<TaskEntity, Lite<UserEntity>?, BillingRuleEntity?>> ApplicableRuleExpression = (wlTask, user) =>
        Database.Query<BillingRuleEntity>().Where(a => a.BillingScript.Entity.Domain.Is(wlTask.Domain)).Where(r => r.Matches(wlTask, user)).OrderBy(a => a.Order).FirstOrDefault();
    [ExpressionField(nameof(ApplicableRuleExpression))]
    public static BillingRuleEntity? ApplicableRule(this TaskEntity wlTask, Lite<UserEntity>? user)
    {
        var ascendantLabels = new AncestorsLabels(wlTask);
        return wlTask.Domain.BillingScriptFromCache().BillingRules.FirstOrDefault(r => r.MatchesInMemory(wlTask, user, ascendantLabels));
    }

    static Expression<Func<TaskEntity, BillingRuleEntity?>> MyApplicableRuleExpression = (task) =>
           Database.Query<BillingRuleEntity>().Where(a => a.BillingScript.Entity.Domain.Is(task.Domain)).Where(r => r.Matches(task, UserEntity.Current)).OrderBy(a => a.Order).FirstOrDefault();
    [ExpressionField(nameof(MyApplicableRuleExpression))]
    public static BillingRuleEntity? MyApplicableRule(this TaskEntity task)
    {
        var ascendantLabels = new AncestorsLabels(task);
        return task.Domain.BillingScriptFromCache().BillingRules.FirstOrDefault(r => r.MatchesInMemory(task, UserEntity.Current, ascendantLabels));
    }

    public class AncestorsLabels
    {
        public HashSet<Lite<TaskLabelEntity>> UntypedLabels;
        public Dictionary<TaskLabelTypeEntity, Lite<TaskLabelEntity>> LabelByType;

        public AncestorsLabels(TaskEntity task)
        {
            var ascendantLabels = task.AncestorTasks().SelectMany(a => a.Labels, (t, l)=> new { Route = t.Route, Label = l.ToLite() }).ToList();

            UntypedLabels = ascendantLabels.Select(a => a.Label).Where(l => l.GetModel<TaskLabelLiteModel>().Type == null).ToHashSet();
            LabelByType = ascendantLabels
                .Where(a => a.Label.GetModel<TaskLabelLiteModel>().Type != null)
                .GroupAggregateToDictionary(a => a.Label.GetModel<TaskLabelLiteModel>().Type!, gr => gr.MaxBy(a => a.Route.GetLevel())!.Label);
        }
    }

    static ResetLazy<FrozenDictionary<Lite<BillingScriptEntity>, BillingScriptEntity>> BillingScriptCache = null!;
    public static BillingScriptEntity RetrieveFromCache(this Lite<BillingScriptEntity> billingScript)
    {
        return BillingScriptCache.Value.GetOrThrow(billingScript);
    }


    static ResetLazy<FrozenDictionary<Lite<IDomainEntity>, BillingScriptEntity>> BillingScriptFromDomainCache = null!;
    public static BillingScriptEntity BillingScriptFromCache(this Lite<IDomainEntity> project)
    {
        return BillingScriptFromDomainCache.Value.GetOrThrow(project);
    }


    [AutoExpressionField]
    public static bool Matches(this BillingRuleEntity rule, TaskEntity task, Lite<UserEntity>? user) => As.Expression(() =>
    (user == null || rule.IfUserGroup == null || rule.IfUserGroup.Entity.Users.Contains(user)) &&

    //(rule.IfLabels.All(l => task.AncestorTasks().Any(at => at.Labels.Any(tl => tl.Is(l))))) &&
    rule.IfLabels.Where(l => l.Entity.Type == null).All(l => task.InheritedLabelsWithoutType().Any(al => al.Is(l))) &&

    rule.IfLabels.Where(l => l.Entity.Type != null).GroupBy(l => l.Entity.Type!).All(gr => gr.Contains(task.InheritedLabelByType(gr.Key)!.ToLite())) &&

    (rule.IfTask == null || (bool)task.Route.IsDescendantOf(rule.IfTask.Entity.Route)));


    public static bool MatchesInMemory(this BillingRuleEntity rule, TaskEntity task, Lite<UserEntity>? user, AncestorsLabels ancestorLabels) =>
    (user == null || rule.IfUserGroup == null || rule.IfUserGroup.RetrieveFromCache().Users.Contains(user)) &&

    //(rule.IfLabels.All(rl => taskAscendantLabels.Contains(rl))) &&
    rule.IfLabels.Where(l => l.GetModel<TaskLabelLiteModel>().Type == null).All(l => ancestorLabels.UntypedLabels.Contains(l)) &&
    rule.IfLabels.Where(l => l.GetModel<TaskLabelLiteModel>().Type != null).GroupBy(l => l.GetModel<TaskLabelLiteModel>().Type!).All(gr => ancestorLabels.LabelByType.TryGetC(gr.Key) is { } l && gr.Contains(l)) &&

    (rule.IfTask == null || (bool)task.Route.IsDescendantOf(rule.IfTaskRoute!.Value));

    [AutoExpressionField]
    public static IQueryable<BillableUserGroupEntity> BillableUserGroups(this UserEntity e) =>
        As.Expression(() => Database.Query<BillableUserGroupEntity>().Where(a => a.Users.Contains(e.ToLite())));

    static ResetLazy<FrozenDictionary<Lite<BillableUserGroupEntity>, BillableUserGroupEntity>> BillableUserGroupsCache = null!;
    public static BillableUserGroupEntity RetrieveFromCache(this Lite<BillableUserGroupEntity> group)
    {
        return BillableUserGroupsCache.Value.GetOrThrow(group);
    }


    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<BillingScriptEntity>()
            .WithSave(BillingScriptOperation.Save)
            .WithUniqueIndex(bs => bs.Domain)
            .WithVirtualMList(bs => bs.BillingRules, br => br.BillingScript)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Domain,
            });

        sb.Schema.EntityEvents<ProjectEntity>().Saved += BillingScriptLogic_Saved; 
        sb.Schema.EntityEvents<ProgramEntity>().Saved += BillingScriptLogic_Saved;
        sb.Schema.EntityEvents<PortfolioEntity>().Saved += BillingScriptLogic_Saved;

        QueryLogic.Expressions.Register((IDomainEntity e) => e.BillingScript(), () => typeof(BillingRuleEntity).NicePluralName());

        sb.Include<BillingRuleEntity>()
            .WithExpressionFrom((ProjectEntity p) => p.BillingRules())
            .WithExpressionFrom((BillableUserGroupEntity p) => p.BillingRules())
            .WithExpressionFrom((TaskLabelEntity p) => p.BillingRules())
            .WithExpressionFrom((TaskEntity p) => p.BillingRules())
            .WithExpressionFrom((OrderPositionEntity p) => p.BillingRules())
            .WithExpressionFrom((TaskEntity p) => p.MyApplicableRule())
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Order,
                e.IfTask,
                e.IfUserGroup,
                e.ThenBehaviour,
                e.ThenOrderPosition,
                e.BillingScript,
            });
        QueryLogic.Expressions.Register((WorkLogEntity e) => e.ApplicableRule()).ForceImplementations = Implementations.By(typeof(BillingRuleEntity));

        sb.Schema.EntityEvents<ProjectEntity>().PreUnsafeDelete += BillingScriptLogic_PreUnsafeDelete;
        sb.Schema.EntityEvents<ProgramEntity>().PreUnsafeDelete += BillingScriptLogic_PreUnsafeDelete;
        sb.Schema.EntityEvents<PortfolioEntity>().PreUnsafeDelete += BillingScriptLogic_PreUnsafeDelete;

        ProjectLogic.OnDeleteWithAlternative += (ProjectEntity toDelete, Lite<ProjectEntity> alternative) => 
        {
            var alternativeBS = Database.Query<BillingScriptEntity>().Where(bs => bs.Domain.Is(alternative)).Single();
            Database.Query<BillingRuleEntity>().Where(br => br.BillingScript.Entity.Domain.Is(toDelete))
                .UnsafeUpdate()
                .Set(br => br.BillingScript, br => alternativeBS.ToLite())
                .Set(br => br.Order, br => alternativeBS.BillingRules.Count + br.Order)
                .Execute();
            Database.Query<BillingScriptEntity>().Where(bs => bs.Domain.Is(toDelete)).UnsafeDelete();
        };


        BillingScriptCache = sb.GlobalLazy(() =>
        {
            var dic = Database.Query<BillingRuleEntity>().Where(a => a.IfTask != null).Select(a => a.IfTask!).Distinct().Select(t => KeyValuePair.Create(t, t.Entity.Route)).ToDictionaryEx();

            return Database.Query<BillingScriptEntity>().ToFrozenDictionaryEx(a => a.ToLite(), a =>
            {
                foreach (var item in a.BillingRules)
                {
                    item.IfTaskRoute = item.IfTask == null ? null : dic.GetOrThrow(item.IfTask);
                }
                return a;
            });

        }, new InvalidateWith(typeof(BillingRuleEntity)));

        BillingScriptFromDomainCache = sb.GlobalLazy(() => BillingScriptCache.Value.Values.ToFrozenDictionaryEx(a => a.Domain), new InvalidateWith(typeof(BillingRuleEntity)));

        BillableUserGroupsCache = sb.GlobalLazy(() => Database.Query<BillableUserGroupEntity>().ToFrozenDictionaryEx(a=>a.ToLite()),
         new InvalidateWith(typeof(BillableUserGroupEntity)));

        sb.Include<BillableUserGroupEntity>()
              .WithSave(BillableUserGroupOperation.Save)
              .WithDelete(BillableUserGroupOperation.Delete)
              .WithExpressionFrom((UserEntity p) => p.BillableUserGroups())
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Name,
                  UsersCount = e.Users.Count
              });

        DomainRoleLogic.RegisterDomain<BillingScriptEntity>(bs => bs.Domain, compile: true);
        DomainRoleLogic.RegisterDomain<BillingRuleEntity>(br => br.BillingScript.Entity.Domain, getDomainFunc: br => br.BillingScript.RetrieveFromCache().Domain);
    }

    private static IDisposable? BillingScriptLogic_PreUnsafeDelete<T>(IQueryable<T> entityQuery) where T : IDomainEntity
    {
        entityQuery.SelectMany(p => Database.Query<BillingScriptEntity>().Where(bs => bs.Domain.Is(p))).UnsafeDelete();
        return null;
    }

    private static void BillingScriptLogic_Saved(IDomainEntity ident, SavedEventArgs args)
    {
        if(args.WasNew && ident.BillingScript() == null)
        {
            var bs = new BillingScriptEntity
            {
                Domain = ident.ToLite(),
            };
            bs.Execute(BillingScriptOperation.Save);
        }
    }
}
