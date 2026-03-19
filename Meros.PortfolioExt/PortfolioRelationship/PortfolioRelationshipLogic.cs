using Meros.Project;
using Meros.Project.Portfolio;
using Meros.Project.Program;
using Signum.Authorization.Rules;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PortfolioExt.PortfolioRelationship;

public static class PortfolioRelationshipLogic
{
    [AutoExpressionField]
    public static bool PolyInCondition(this IDomainEntity entity, TypeConditionSymbol typeConditions) =>
    As.Expression(() =>
    entity is PortfolioEntity ? ((PortfolioEntity)entity).InCondition(typeConditions) :
    entity is ProgramEntity ? ((ProgramEntity)entity).InCondition(typeConditions) :
    entity is ProjectEntity ? ((ProjectEntity)entity).InCondition(typeConditions) :
    false
);

    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;



        sb.Include<PortfolioRelationshipEntity>()
          .WithSave(PortfolioRelationshipOperation.Save)
          .WithDelete(PortfolioRelationshipOperation.Delete)
          .WithUniqueIndex(a => new { a.Source, a.Target })
          .WithQuery(() => e => new
          {
              Entity = e,
              e.Id,
              e.Type,
              e.Source,
              e.Target,
              e.Description
          });

        TypeConditionLogic.Register(DomainCondition.Domain_Read, (PortfolioRelationshipEntity pr) => pr.Source.Entity.PolyInCondition(DomainCondition.Domain_Read) && pr.Target.Entity.PolyInCondition(DomainCondition.Domain_Read));
        TypeConditionLogic.Register(DomainCondition.Domain_Write, (PortfolioRelationshipEntity pr) => pr.Source.Entity.PolyInCondition(DomainCondition.Domain_Write) && pr.Target.Entity.PolyInCondition(DomainCondition.Domain_Write));
        TypeConditionLogic.Register(DomainCondition.Domain_Admin, (PortfolioRelationshipEntity pr) => pr.Source.Entity.PolyInCondition(DomainCondition.Domain_Admin) && pr.Target.Entity.PolyInCondition(DomainCondition.Domain_Admin));

    }
}
