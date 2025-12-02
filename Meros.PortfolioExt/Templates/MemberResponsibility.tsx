import React from "react";
import { AutoLine, CheckboxLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { DomainResponsibilityEntity, DomainResponsibilityGroupEntity, MemberResponsibilityEntity, PlannedBudgetEntity, PlannedCapacityEntity } from "../Meros.PortfolioExt";
import { DomainRoleEntity } from "../../Meros.Project/Meros.Project";

export default function MemberResponsibility(p: { ctx: TypeContext<MemberResponsibilityEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.member)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.responsibility)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.responsibilityGroup)} />
        </div>
      </div>
    </div>
  );
}
