using Meros.Project;
using Signum.Authorization.Rules;
using System.Collections.Frozen;

namespace Meros.Tasks;

public static class LabelLogic
{
    [AutoExpressionField]
    public static IQueryable<TaskLabelEntity> Labels(this IDomainEntity e) => As.Expression(() => Database.Query<TaskLabelEntity>().Where(t => t.Domain.Is(e)));

    [AutoExpressionField]
    public static IQueryable<TaskEntity> Tasks(this TaskLabelEntity e) => As.Expression(() => Database.Query<TaskEntity>().Where(a => a.Labels.Contains(e)));




    public static ResetLazy<FrozenSet<TaskLabelTypeEntity>> LabelTypesCache = null!;
    public static ResetLazy<FrozenDictionary<Lite<TaskLabelEntity>, TaskLabelEntity>> LabelCache = null!;

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<TaskLabelTypeEntity>()
          .WithSave(TaskLabelTypeOperation.Save)
          .WithDelete(TaskLabelTypeOperation.Delete)
          .WithQuery(() => e => new
          {
              Entity = e,
              e.Id,
              e.Name,
          });


        LabelTypesCache = sb.GlobalLazy(() => Database.Query<TaskLabelTypeEntity>().ToFrozenSet(), new InvalidateWith(typeof(TaskLabelTypeEntity)));

        sb.Include<TaskLabelEntity>()
          .WithUniqueIndex(l => new { l.Name, l.Domain, l.Type }, l => l.State == TaskLabelState.Active)
          .WithUniqueIndex(l => new { l.Domain,l.JiraLegacyId})
          .WithExpressionFrom((IDomainEntity p) => p.Labels())
          .WithExpressionTo(l => l.Tasks())
          .WithQuery(() => t => new
          {
              Entity = t,
              t.Id,
              t.Name,
              t.Domain,
              t.Type,
              t.State,
          });

        LabelCache = sb.GlobalLazy(() => Database.Query<TaskLabelEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(TaskLabelEntity)));

        LabelGraph.Register();

        Lite.RegisterLiteModelConstructor((TaskLabelEntity l) => new TaskLabelLiteModel
        {
            Name = l.Name,
            Color = l.Color,
            Type = l.Type,
        });

    


        sb.Include<TeamMemberEntity>()
          .WithSave(TeamMemberOperation.Save)
          .WithDelete(TeamMemberOperation.Delete)
          .WithQuery(() => e => new
          {
              Entity = e,
              e.Id,
              e.Team,
              e.User
          });


    }

    public static TaskLabelEntity RetrieveFromCache(this Lite<TaskLabelEntity> lite)
    {
        return LabelCache.Value.GetOrThrow(lite);
    }
}

public class LabelGraph : Graph<TaskLabelEntity, TaskLabelState>
{
    public static void Register()
    {
        GetState = f => f.State;

        new Graph<TaskLabelEntity>.Execute(TaskLabelOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (l, _) => { },
        }.Register();

        new Execute(TaskLabelOperation.Discard)
        {
            FromStates = { TaskLabelState.Active },
            ToStates = { TaskLabelState.Discarded },
            Execute = (l, _) => { l.State = TaskLabelState.Discarded; },
        }.Register();

        new Execute(TaskLabelOperation.Reactivate)
        {
            FromStates = { TaskLabelState.Discarded },
            ToStates = { TaskLabelState.Active },
            Execute = (l, _) => { l.State = TaskLabelState.Active; },
        }.Register();

        new Graph<TaskLabelEntity>.Delete(TaskLabelOperation.Delete)
        {
            Delete = (l, _) =>
            {
                Database.MListQuery((TaskEntity e) => e.Labels)
                  .Where(mle => mle.Element.Is(l))
                  .UnsafeDeleteMList();

                l.Delete();
            },
        }.Register();

        new Graph<TaskLabelEntity>.Delete(TaskLabelOperation.DeleteWithAlternative)
        {
            Delete = (lab, args) =>
            {
                var alternative = args.GetArg<Lite<TaskLabelEntity>>();
                if (!alternative.InDB(a => a.Domain).Is(lab.Domain))
                    throw new InvalidOperationException("Different project");


                Database.MListQuery((TaskEntity e) => e.Labels)
                .Where(mle => mle.Parent.Labels.Contains(lab) && mle.Element.Is(alternative))
                .UnsafeDeleteMList();


                Administrator.MoveAllForeignKeys(lab.ToLite(), alternative);

                lab.Delete();
            },
        }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();
    }
}

public static class DomainLabelLogic
{
    [AutoExpressionField]
    public static IQueryable<TaskLabelEntity> ParentLabels(this IDomainEntity e) =>
    As.Expression(() => Database.Query<ChildDomainLabelEntity>().Where(a => a.Child.Is(e)).Select(l => l.Label.Entity));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        sb.Include<ChildDomainLabelEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Child,
                e.Label
            });

        QueryLogic.Expressions.Register((IDomainEntity d) => d.ParentLabels(), TaskLabelMessage.ParentLabels);


        new Graph<IDomainEntity>.Execute(ChildDomainLabelOperation.AssignToParentLabel)
        {
            CanExecute = e => e.Parent() != null ? null : TaskLabelMessage.ParentDomainIsNotSet.NiceToString(),
            Execute = (e, args) =>
            {
                var label = args.GetArg<Lite<TaskLabelEntity>>();
                var parent = e.Parent();
                new ChildDomainLabelEntity
                {
                    Parent = parent!,
                    Child = e.ToLite(),
                    Label = label
                }.Save();
            },
        }.Register();

        new Graph<IDomainEntity>.Execute(ChildDomainLabelOperation.RemoveAssignedLabel)
        {
            CanExecute = e => Database.Query<ChildDomainLabelEntity>().Any(a => a.Child.Is(e)) ? null : TaskLabelMessage.NoAssignedParentLabels.NiceToString(),
            Execute = (e, args) =>
            {
                var label = args.GetArg<Lite<ChildDomainLabelEntity>>();
                label.InDB().UnsafeDelete();
            },
        }.Register();


        DomainRoleLogic.RegisterDomain<ChildDomainLabelEntity>(l => l.Parent, compile: true);

    }
}
