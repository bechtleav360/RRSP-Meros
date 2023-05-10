import * as React from 'react'
import { EntityLine, TypeContext, ValueLine } from '@framework/Lines';
import { RiskCategoryEntity } from '../Agile360.ProMT';

export default function RiskCategory(p: { ctx: TypeContext<RiskCategoryEntity> }) {
  var ctx = p.ctx;
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(c => c.table)} readOnly/>
      <ValueLine ctx={ctx.subCtx(c => c.name)} />
      <ValueLine ctx={ctx.subCtx(c => c.color)} />
      <ValueLine ctx={ctx.subCtx(c => c.fontColor)} />
    </div>
  );
}

