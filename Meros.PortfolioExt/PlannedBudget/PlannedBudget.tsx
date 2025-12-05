import React from "react";
import { AutoLine, TypeContext } from "@framework/Lines";
import { PlannedBudgetEntity } from "./Meros.PortfolioExt.PlannedBudget";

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
