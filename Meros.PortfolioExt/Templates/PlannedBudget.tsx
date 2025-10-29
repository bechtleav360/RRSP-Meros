import React from "react";
import { AutoLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PlannedBudgetEntity, PlannedCapacityEntity } from "../Meros.PortfolioExt";

export default function PlannedBudget(p: { ctx: TypeContext<PlannedBudgetEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.domain)} />
        </div>
      </div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.startDate)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.endDate)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.budgetAmount)} />
        </div>
      </div>
    </div>
  );
}
