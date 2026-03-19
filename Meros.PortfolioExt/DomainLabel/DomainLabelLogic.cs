using Meros.PortfolioExt.InitiationRequest;
using Meros.Project;
using Meros.Project.Portfolio;
using Meros.Tasks;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Utilities.ExpressionTrees;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PortfolioExt.DomainLabel;
public static class DomainLabelLogic
{
    [AutoExpressionField]
    public static IQueryable<DomainLabelEntity> DomainLabels(this IDomainEntity e) =>
        As.Expression(() => Database.Query<DomainAssignedLabelEntity>().Where(a => a.Domain.Is(e)).OrderBy(d => d.Label.Entity.Name).Select(a => a.Label.Entity));

    [AutoExpressionField]
    public static IQueryable<DomainLabelEntity> LabelsByParents(this IDomainEntity e) =>
        As.Expression(() => Database.Query<DomainAssignedLabelByParentEntity>().Where(a => a.Child.Is(e)).OrderBy(d => d.Label.Entity.Name).Select(a => a.Label.Entity));

    [AutoExpressionField]
    public static IQueryable<DomainLabelEntity> AllLabels(this IDomainEntity e) =>
        As.Expression(() => Database.Query<DomainLabelEntity>().Where(l => e.DomainLabels().Contains(l) || e.LabelsByParents().Contains(l)).OrderBy(l => l.Name));

    [AutoExpressionField]
    public static DomainLabelToolTipModel LabelsToolTip(this IDomainEntity entity) => 
        As.Expression(() => new DomainLabelToolTipModel { Labels = entity.AllLabels().Select(l => l.ToLite()).ToList() });

    [AutoExpressionField]
    public static bool IsUsed(this DomainLabelEntity entity) =>
        As.Expression(() => Database.Query<DomainAssignedLabelEntity>().DisableQueryFilter().Any(a => a.Label.Is(entity)) || 
            Database.Query<DomainAssignedLabelByParentEntity>().DisableQueryFilter().Any(a => a.Label.Is(entity)));

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        sb.Include<DomainLabelEntity>()
            .WithSave(DomainLabelOperation.Save)
            .WithDelete(DomainLabelOperation.Delete)
            .WithLiteModel(l => new DomainLabelLiteModel { Name = l.Name, Color = l.Color })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Name,
            });

        sb.Include<DomainAssignedLabelEntity>()
            .WithSave(DomainAssignedLabelOperation.Save)
            .WithDelete(DomainAssignedLabelOperation.Delete)
            .WithUniqueIndex(dl => new { dl.Domain, dl.Label })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Domain,
                e.Label
            });

        sb.Include<DomainAssignedLabelByParentEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Parent,
                e.Child,
                e.Label
            });

        QueryLogic.Expressions.Register((IDomainEntity d) => d.DomainLabels(), typeof(DomainLabelEntity).NicePluralName);
        QueryLogic.Expressions.Register((IDomainEntity d) => d.LabelsByParents(), DomainLabelMessage.LabelsByParents);
        QueryLogic.Expressions.Register((IDomainEntity d) => d.AllLabels(), DomainLabelMessage.AllLabels);
        QueryLogic.Expressions.Register((IDomainEntity d) => d.LabelsToolTip(), DomainLabelMessage.LabelsToolTip);

        new Graph<IDomainEntity>.Execute(DomainAssignedLabelOperation.AssignLabel)
        {
            Execute = (e, args) =>
            {
                var label = args.GetArg<Lite<DomainLabelEntity>>();
                new DomainAssignedLabelEntity
                {
                    Domain = e.ToLite(),
                    Label = label,
                }.Execute(DomainAssignedLabelOperation.Save);
            },
        }.Register();

        new Graph<IDomainEntity>.Execute(DomainAssignedLabelOperation.RemoveLabel)
        {
            CanExecute = e => e.DomainLabels().Any() ? null : DomainLabelMessage.NoAssignedLabels.NiceToString(),
            Execute = (e, args) =>
            {
                var al = args.TryGetArgC<Lite<DomainAssignedLabelEntity>>();
                if (al != null)
                    al.InDB().UnsafeDelete();
                else
                {
                    var assignedLabel = Database.Query<DomainAssignedLabelEntity>().SingleEx(a => a.Domain.Is(e) && a.Label.Is(args.GetArg<Lite<DomainLabelEntity>>()));
                    assignedLabel.InDB().UnsafeDelete();
                }
            },
        }.Register();

        new Graph<IDomainEntity>.Execute(DomainAssignedLabelByParentOperation.AssignLabelByParent)
        {
            CanExecute = e => e.Parent() != null ? null : DomainLabelMessage.ParentDomainIsNotSet.NiceToString(),
            Execute = (e, args) =>
            {
                var label = args.GetArg<Lite<DomainLabelEntity>>();
                new DomainAssignedLabelByParentEntity
                {
                    Parent = e.Parent()!,
                    Child = e.ToLite(),
                    Label = label,
                }.Save();
            },
        }.Register();

        new Graph<IDomainEntity>.Execute(DomainAssignedLabelByParentOperation.RemoveLabelByParent)
        {
            CanExecute = e => e.LabelsByParents().Any() ? null : DomainLabelMessage.NoAssignedParentLabels.NiceToString(),
            Execute = (e, args) =>
            {
                var label = args.GetArg<Lite<DomainAssignedLabelByParentEntity>>();
                label.InDB().UnsafeDelete();
            },
        }.Register();

        DomainRoleLogic.RegisterModuleName(typeof(DomainLabelLogic), () => typeof(DomainLabelEntity).NicePluralName());

        DomainRoleLogic.RegisterDomain<DomainAssignedLabelEntity>(l => l.Domain);
        DomainRoleLogic.RegisterDomain<DomainAssignedLabelByParentEntity>(l => l.Parent);
        TypeConditionLogic.Register<DomainLabelEntity>(DomainCondition.Domain_Write, 
            dl => !dl.IsUsed() && UserEntity.Current.Members().Any(m => m.Role!.Entity.GetAccessLevel(typeof(DomainAssignedLabelEntity)) >= AccessLevel.Write));
    }
}

public class DomainLabelToolTipModel
{
    public List<Lite<DomainLabelEntity>> Labels { get; set; } = [];
}
