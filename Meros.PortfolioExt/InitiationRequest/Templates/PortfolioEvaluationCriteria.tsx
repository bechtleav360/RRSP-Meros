import React from "react";
import { AutoLine, TypeContext } from "@framework/Lines";
import { PortfolioEvaluationCriteriaEntity } from "../Meros.PortfolioExt.InitiationRequest";

export default function PortfolioEvaluationCriteria(p: { ctx: TypeContext<PortfolioEvaluationCriteriaEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(a => a.subCategory)} />
      <AutoLine ctx={ctx.subCtx(a => a.name)} />
      <AutoLine ctx={ctx.subCtx(a => a.description)} />
      <AutoLine ctx={ctx.subCtx(a => a.weight)} />
      <AutoLine ctx={ctx.subCtx(a => a.reverse)} />
    </div>
  );
}
