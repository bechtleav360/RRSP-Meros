using Meros.PortfolioExt.LessonsLearned;
using Meros.Project;
using Meros.Project.Portfolio;
using Meros.Project.Program;
using Signum.Authorization.Rules;
using Signum.Utilities.ExpressionTrees;
using System;
using System.Collections.Generic;
using System.Text;

namespace Meros.PortfolioExt.Responsibilities;

public static class DomainResponsibilityLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        sb.Include<DomainResponsibilityEntity>()
            .WithSave(DomainResponsibilityOperation.Save)
            .WithDelete(DomainResponsibilityOperation.Delete)
            .WithUniqueIndex(d => new {d.DomainLevel, d.DisplayAsOwner}, d => d.DisplayAsOwner == true)
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.DomainLevel,
                e.Name,
                e.ShortName,
                e.Description,
                e.Level
            });

        sb.Include<DomainResponsibilityGroupEntity>()
                  .WithSave(DomainResponsibilityGroupOperation.Save)
                  .WithDelete(DomainResponsibilityGroupOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Domain,
                      e.Name
                  });

        sb.Include<MemberResponsibilityEntity>()
                  .WithSave(MemberResponsibilityOperation.Save)
                  .WithDelete(MemberResponsibilityOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Member,
                      e.Responsibility,
                      e.ResponsibilityGroup
                  });



        QueryLogic.Queries.Register(ReportingParentQuery.Programs, () =>
            from p in Database.Query<ProgramEntity>().DisableQueryFilter()
            select new
            {
                Entity = p,
                p.Name,
                p.Manager
            });

        QueryLogic.Queries.Register(ReportingParentQuery.Portfolios, () =>
            from p in Database.Query<PortfolioEntity>().DisableQueryFilter()
            select new
            {
                Entity = p,
                p.Name,
                Manager = p.Responsible
            });

        QueryAuthLogic.SetMaxAutomaticUpgrade(ReportingParentQuery.Programs, QueryAllowed.EmbeddedOnly);
        QueryAuthLogic.SetMaxAutomaticUpgrade(ReportingParentQuery.Portfolios, QueryAllowed.EmbeddedOnly);

        DomainRoleLogic.RegisterModuleName(typeof(DomainResponsibilityLogic), () => DomainResponsibilityMessage.Governance.NiceToString());
        DomainRoleLogic.RegisterDomain<DomainResponsibilityGroupEntity>(ir => ir.Domain);
        DomainRoleLogic.RegisterDomain<MemberResponsibilityEntity>(ir => ir.Member.Entity.Domain);
    }
}
