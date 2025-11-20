import React from "react";
import { AutoLine, CheckboxLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { ExpenditureEntity, RevenueEntity } from "../Meros.Financials";

export default function Expenditure(p: { ctx: TypeContext<ExpenditureEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>

      <div className="row">
        <div className="col-sm-7">
          <AutoLine ctx={ctx.subCtx(a => a.project)} readOnly={ctx.value.project != null} />
        </div>
        <div className="col-sm-5">
          <AutoLine ctx={ctx.subCtx(a => a.state)} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-7">
          <AutoLine ctx={ctx.subCtx(a => a.type)} />
        </div>
        <div className="col-sm-5">
          <AutoLine ctx={ctx.subCtx(a => a.date)} />
        </div>
      </div>


      <div className="row">
        <div className="col-sm-7">
          <AutoLine ctx={ctx.subCtx(a => a.partner)} />
        </div>
        <div className="col-sm-5">
          <AutoLine ctx={ctx.subCtx(a => a.amount)} />
        </div>
      </div>

    </div>
  );
}
