using Meros.Project;
using Signum.Authorization.Rules;
using System.Collections.Frozen;

namespace Meros.Tasks;

public static class LabelLogic
{
    [AutoExpressionField]
    public static IQueryable<LabelEntity> Labels(this IDomainEntity e) => As.Expression(() => Database.Query<LabelEntity>().Where(t => t.Domain.Is(e)));

    [AutoExpressionField]
    public static IQueryable<TaskEntity> Tasks(this LabelEntity e) => As.Expression(() => Database.Query<TaskEntity>().Where(a => a.Labels.Contains(e)));


    [AutoExpressionField]
    public static IQueryable<LabelEntity> ParentLabels(this IDomainEntity e) =>
        As.Expression(() => Database.Query<ChildDomainLabelEntity>().Where(a => a.Child.Is(e)).Select(l => l.Label.Entity));

    public static ResetLazy<FrozenSet<LabelTypeEntity>> LabelTypesCache = null!;
    public static ResetLazy<FrozenDictionary<Lite<LabelEntity>, LabelEntity>> LabelCache = null!;

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        sb.Include<LabelTypeEntity>()
          .WithSave(LabelTypeOperation.Save)
          .WithDelete(LabelTypeOperation.Delete)
          .WithQuery(() => e => new
          {
              Entity = e,
              e.Id,
              e.Name,
          });


        LabelTypesCache = sb.GlobalLazy(() => Database.Query<LabelTypeEntity>().ToFrozenSet(), new InvalidateWith(typeof(LabelTypeEntity)));

        sb.Include<LabelEntity>()
          .WithUniqueIndex(l => new { l.Name, l.Domain, l.Type }, l => l.State == LabelState.Active)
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

        LabelCache = sb.GlobalLazy(() => Database.Query<LabelEntity>().ToFrozenDictionary(a => a.ToLite()), new InvalidateWith(typeof(LabelEntity)));

        LabelGraph.Register();

        Lite.RegisterLiteModelConstructor((LabelEntity l) => new LabelLiteModel
        {
            Name = l.Name,
            Color = l.Color,
            Type = l.Type,
        });

        sb.Include<ChildDomainLabelEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Child,
                e.Label
            });

        QueryLogic.Expressions.Register((IDomainEntity d) => d.ParentLabels(), LabelMessage.ParentLabels);

        new Graph<IDomainEntity>.Execute(ChildDomainLabelOperation.AssignToParentLabel)
        {
            CanExecute = e => e.Parent() != null ? null : LabelMessage.ParentDomainIsNotSet.NiceToString(),
            Execute = (e, args) => 
            { 
                var label = args.GetArg<Lite<LabelEntity>>();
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
            CanExecute = e => Database.Query<ChildDomainLabelEntity>().Any(a => a.Child.Is(e)) ? null : LabelMessage.NoAssignedParentLabels.NiceToString(),
            Execute = (e, args) => 
            { 
                var label = args.GetArg<Lite<ChildDomainLabelEntity>>();
                label.InDB().UnsafeDelete();
            },
        }.Register();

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

    public static LabelEntity RetrieveFromCache(this Lite<LabelEntity> lite)
    {
        return LabelCache.Value.GetOrThrow(lite);
    }
}

public class LabelGraph : Graph<LabelEntity, LabelState>
{
    public static void Register()
    {
        GetState = f => f.State;

        new Graph<LabelEntity>.Execute(LabelOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (l, _) => { },
        }.Register();

        new Execute(LabelOperation.Discard)
        {
            FromStates = { LabelState.Active },
            ToStates = { LabelState.Discarded },
            Execute = (l, _) => { l.State = LabelState.Discarded; },
        }.Register();

        new Execute(LabelOperation.Reactivate)
        {
            FromStates = { LabelState.Discarded },
            ToStates = { LabelState.Active },
            Execute = (l, _) => { l.State = LabelState.Active; },
        }.Register();

        new Graph<LabelEntity>.Delete(LabelOperation.Delete)
        {
            Delete = (l, _) =>
            {
                Database.MListQuery((TaskEntity e) => e.Labels)
                  .Where(mle => mle.Element.Is(l))
                  .UnsafeDeleteMList();

                l.Delete();
            },
        }.Register();

        new Graph<LabelEntity>.Delete(LabelOperation.DeleteWithAlternative)
        {
            Delete = (lab, args) =>
            {
                var alternative = args.GetArg<Lite<LabelEntity>>();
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
