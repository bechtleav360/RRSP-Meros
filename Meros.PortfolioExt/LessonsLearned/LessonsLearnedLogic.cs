using Meros.Project;
using Meros.Protocol;
using Meros.Tasks;
using Microsoft.Graph.Education.Classes.Item.Assignments.Item.Submissions.Item.Return;
using Signum.Authorization;
using Signum.Authorization.Rules;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PortfolioExt.LessonsLearned;
public static class LessonsLearnedLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        sb.Include<LessonsLearnedEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Title,
                e.Type,
                e.Domain
            });
        LessonLearnedGraph.Register();

        DomainRoleLogic.RegisterDomain<LessonsLearnedEntity>(ll => ll.Domain, dr => dr.Mixin<DomainRoleTaskMixin>().Tasks);

        TypeConditionLogic.Register(LessonsLearnedCondition.OnlyMe, (LessonsLearnedEntity ll) => ll.Visibility == LessonsLearnedVisibility.ForMe && ll.CreatedBy.Is(UserEntity.Current));
        TypeConditionLogic.Register(LessonsLearnedCondition.EveryOne, (LessonsLearnedEntity ll) => ll.Visibility == LessonsLearnedVisibility.ForEveryOne);       
        TypeConditionLogic.Register(LessonsLearnedCondition.Members, 
            (LessonsLearnedEntity ll) => ll.Visibility == LessonsLearnedVisibility.ForCurrentMembers && ll.Domain.Entity.Members().Any(m => m.User.Is(UserEntity.Current)),
            (LessonsLearnedEntity ll) => ll.Visibility == LessonsLearnedVisibility.ForCurrentMembers && ll.Domain.GetMyMember() != null);
    }
}

public class LessonLearnedGraph : Graph<LessonsLearnedEntity>
{
    public static void Register()
    {
        new Execute(LessonsLearnedOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => 
            {
                if (e.IsNew)
                    e.SetReadonly(l => l.CreatedBy, UserEntity.Current);
            },
        }.Register();

        new Delete(LessonsLearnedOperation.Delete)
        {
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}
