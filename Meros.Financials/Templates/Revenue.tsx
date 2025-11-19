import React from "react";
import { AutoLine, CheckboxLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { RevenueEntity } from "../Meros.Financials";

export default function Revenue(p: { ctx: TypeContext<RevenueEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(a => a.project)} readOnly={ctx.value.project != null} />

      <div className="row">
        <div className="col-sm-8">
      <AutoLine ctx={ctx.subCtx(a => a.title)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.amount)} />
        </div>
    </div>

      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.year)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.chapter)} />
        </div>
        <div className="col-sm-4 pt-3">
          <CheckboxLine ctx={ctx.subCtx(a => a.isTransferable)} inlineCheckbox="block" />
          <CheckboxLine ctx={ctx.subCtx(a => a.eUCoFounding)} inlineCheckbox="block" />
        </div>
      </div>
    </div>
  );
}
