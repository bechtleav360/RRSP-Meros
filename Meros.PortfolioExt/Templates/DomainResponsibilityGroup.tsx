import React from "react";
import { AutoLine, CheckboxLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { DomainResponsibilityEntity, DomainResponsibilityGroupEntity, PlannedBudgetEntity, PlannedCapacityEntity } from "../Meros.PortfolioExt";
import { DomainRoleEntity } from "../../Meros.Project/Meros.Project";

export default function DomainResponsibilityGroup(p: { ctx: TypeContext<DomainResponsibilityGroupEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.domain)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.name)} />
        </div>
      </div>
    </div>
  );
}
