import React from "react";
import { AutoLine, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PortfolioEvaluationCriteriaEntity } from "../Meros.Portfolio";
export default function PortfolioEvaluationCriteria(p: { ctx: TypeContext<PortfolioEvaluationCriteriaEntity> }): React.JSX.Element {

  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.dimension)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.order)} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.weight)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.reverse)} />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(a => a.disabled)} />
    </div>
  );
}

