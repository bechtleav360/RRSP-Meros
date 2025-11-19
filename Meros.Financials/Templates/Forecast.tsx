import React from "react";
import { AutoLine, CheckboxLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { ExpeditureEntity, ForecastEntity, RevenueEntity } from "../Meros.Financials";

export default function Forecast(p: { ctx: TypeContext<ForecastEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>

       <div className="row">
        <div className="col-sm-7">
      <AutoLine ctx={ctx.subCtx(a => a.project)} readOnly={ctx.value.project != null} />
        </div>
      </div>

             <div className="row">
        <div className="col-sm-7">
          <AutoLine ctx={ctx.subCtx(a => a.year)} />
        </div>
        <div className="col-sm-5">
          <AutoLine ctx={ctx.subCtx(a => a.quarter)} />
        </div>
       <div className="col-sm-5">
          <AutoLine ctx={ctx.subCtx(a => a.amount)} />
        </div>
    </div>



    </div>
  );
}
