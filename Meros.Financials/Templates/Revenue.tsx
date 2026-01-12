import React from "react";
import { AutoLine, CheckboxLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { RevenueEntity } from "../Meros.Financials";

export default function Revenue(p: { ctx: TypeContext<RevenueEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(a => a.project)} readOnly={ctx.value.project != null} />

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.title)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.type)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.amount)} />
        </div>
    </div>

      <div className="row">
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.financialYear)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.cameralisticAllocation)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.status)} />
        </div>
      </div>
    </div>
  );
}
